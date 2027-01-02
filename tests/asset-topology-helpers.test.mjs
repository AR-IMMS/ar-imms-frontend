import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.')) {
        throw error;
      }
      return next(specifier + '.ts', context);
    }
  },
});

const { buildPurgeActionPlan, PURGE_ENTITY_META } = await import(
  '../src/features/web-dashboard/asset-management/components/modal/purge-modal-copy.ts'
);
const { getLifecycleCopy } = await import(
  '../src/features/web-dashboard/asset-management/components/modal/lifecycle-modal-copy.ts'
);
const { unmapAllAssetsInRack, unplaceAllRacksInRoom } = await import(
  '../src/features/web-dashboard/asset-management/lib/utils/batch-topology-detach.ts'
);
const {
  buildMaintenanceStatePayload,
  getNextMaintenanceTargetState,
  MAINTENANCE_REASON_MAX_LENGTH,
  MAINTENANCE_TICKET_ID_MAX_LENGTH,
  parseMaintenanceStateResponse,
} = await import(
  '../src/features/web-dashboard/asset-management/lib/utils/maintenance-state.ts'
);

test('buildPurgeActionPlan classifies hard blockers and auto-detach plans accurately', () => {
  const siteBlocked = buildPurgeActionPlan({
    entityType: 'site',
    activeRoomCount: 1,
    retiredRoomCount: 2,
  });
  assert.equal(siteBlocked.hardBlockers.length, 2);

  const roomWithRacks = buildPurgeActionPlan({
    entityType: 'room',
    activeRackCount: 3,
  });
  assert.equal(roomWithRacks.hardBlockers.length, 0);
  assert.equal(roomWithRacks.needsUnplaceRoomRacks, true);
  assert.equal(roomWithRacks.confirmLabel, 'Unplace all & Delete permanently');

  const rackQrOnly = buildPurgeActionPlan({
    entityType: 'rack',
    placedNodeCount: 0,
    isPlaced: false,
    hasActiveQr: true,
  });
  assert.equal(rackQrOnly.needsDeactivateQr, true);
  assert.equal(rackQrOnly.confirmLabel, 'Deactivate & Delete permanently');

  const rackFull = buildPurgeActionPlan({
    entityType: 'rack',
    placedNodeCount: 2,
    isPlaced: true,
    hasActiveQr: true,
  });
  assert.equal(rackFull.needsUnmapRackNodes, true);
  assert.equal(rackFull.needsUnplaceSelf, true);
  assert.equal(rackFull.needsDeactivateQr, true);
  assert.equal(rackFull.confirmLabel, 'Unplace, Deactivate & Delete');

  const rackPlacedOnly = buildPurgeActionPlan({
    entityType: 'rack',
    placedNodeCount: 0,
    isPlaced: true,
    hasActiveQr: false,
  });
  assert.equal(rackPlacedOnly.confirmLabel, 'Unplace & Delete permanently');

  const nodeQrOnly = buildPurgeActionPlan({
    entityType: 'node',
    isPlaced: false,
    hasActiveQr: true,
  });
  assert.equal(nodeQrOnly.confirmLabel, 'Deactivate & Delete permanently');

  const nodePlacedOnly = buildPurgeActionPlan({
    entityType: 'node',
    isPlaced: true,
    hasActiveQr: false,
  });
  assert.equal(nodePlacedOnly.confirmLabel, 'Unmap & Delete permanently');

  const nodePlacedAndQr = buildPurgeActionPlan({
    entityType: 'node',
    isPlaced: true,
    hasActiveQr: true,
  });
  assert.equal(nodePlacedAndQr.confirmLabel, 'Unmap, Deactivate & Delete');

  const nodeMaint = buildPurgeActionPlan({
    entityType: 'node',
    isMaintenance: true,
    isPlaced: true,
    hasActiveQr: true,
  });
  assert.equal(nodeMaint.hardBlockers.length, 1);

  const nodeWithAgent = buildPurgeActionPlan({
    entityType: 'node',
    isPlaced: false,
    hasActiveQr: false,
    hasBoundAgent: true,
  });
  assert.equal(nodeWithAgent.hardBlockers.length, 0);
  assert.equal(nodeWithAgent.confirmLabel, 'Delete permanently');
  assert.match(nodeWithAgent.autoDetachReasons.join(' '), /revoked/i);
  assert.match(PURGE_ENTITY_META.node.warningText, /pending enrollment invitations/i);
});

test('getLifecycleCopy matches BE 3d5dacd unmap/unretire/retire rules', () => {
  const unmap = getLifecycleCopy('unmap-node', { isPlaced: true });
  assert.equal(unmap.description.includes('revoked'), false);

  const unretire = getLifecycleCopy('unretire-node', {});
  assert.equal(unretire.description.includes('Enrollment gate'), false);
  assert.equal(unretire.description.includes('revoked'), false);

  const retireUnbound = getLifecycleCopy('retire-node', {
    isPlaced: false,
    hasBoundAgent: false,
  });
  assert.match(retireUnbound.description, /permanently revoked/i);

  const retireBound = getLifecycleCopy('retire-node', {
    isPlaced: true,
    hasBoundAgent: true,
  });
  assert.match(retireBound.description, /currently bound Fleet Agent/i);
  assert.match(retireBound.description, /permanently revoked/i);
});

test('unplaceAllRacksInRoom chains updated ETags sequentially across racks', async () => {
  const seen = [];
  const progress = [];

  const count = await unplaceAllRacksInRoom({
    roomId: 'room-1',
    racks: [
      { rack_id: 'rack-a', name: 'Rack A' },
      { rack_id: 'rack-b', name: 'Rack B' },
      { rack_id: 'rack-c', name: 'Rack C' },
    ],
    resolveInitialEtag: async () => '"1"',
    unplaceRack: async ({ rackId, etag }) => {
      seen.push([rackId, etag]);
      const nextRev = Number(etag.replace(/"/g, '')) + 1;
      return {
        headers: new Headers(),
        data: { layout_revisions: [{ room_id: 'room-1', revision: nextRev }] },
      };
    },
    onProgress: (msg) => progress.push(msg),
  });

  assert.equal(count, 3);
  assert.deepEqual(seen, [
    ['rack-a', '"1"'],
    ['rack-b', '"2"'],
    ['rack-c', '"3"'],
  ]);
  assert.deepEqual(progress, [
    'Unplacing rack 1/3…',
    'Unplacing rack 2/3…',
    'Unplacing rack 3/3…',
  ]);
});

test('unmapAllAssetsInRack unmaps mounted assets sequentially with progress updates', async () => {
  const order = [];
  const progress = [];

  const count = await unmapAllAssetsInRack({
    assets: [
      { id: 'n-1', name: 'Node 1' },
      { id: 'n-2', name: 'Node 2' },
    ],
    unmapAsset: async ({ assetId }) => {
      order.push(assetId);
    },
    onProgress: (msg) => progress.push(msg),
  });

  assert.equal(count, 2);
  assert.deepEqual(order, ['n-1', 'n-2']);
  assert.deepEqual(progress, ['Unmapping node 1/2…', 'Unmapping node 2/2…']);
});

test('maintenance-state helpers validate payloads and parse flat or wrapped responses', () => {
  assert.equal(getNextMaintenanceTargetState('ACTIVE'), 'MAINTENANCE');
  assert.equal(getNextMaintenanceTargetState('MAINTENANCE'), 'ACTIVE');
  assert.equal(getNextMaintenanceTargetState('RETIRED'), null);

  const lockPayload = buildMaintenanceStatePayload({
    currentState: 'ACTIVE',
    reason: '  Replace PSU fan  ',
    ticketId: '  TK-88  ',
  });
  assert.equal(lockPayload.error, null);
  assert.deepEqual(lockPayload.payload, {
    target_state: 'MAINTENANCE',
    reason: 'Replace PSU fan',
    ticket_id: 'TK-88',
  });

  const unlockWithoutTicket = buildMaintenanceStatePayload({
    currentState: 'MAINTENANCE',
    reason: '  Cleared after abort  ',
    ticketId: '   ',
  });
  assert.equal(unlockWithoutTicket.error, null);
  assert.deepEqual(unlockWithoutTicket.payload, {
    target_state: 'ACTIVE',
    reason: 'Cleared after abort',
  });
  assert.equal('ticket_id' in unlockWithoutTicket.payload, false);

  assert.equal(
    buildMaintenanceStatePayload({ currentState: 'ACTIVE', reason: '   ' })
      .payload,
    null
  );
  assert.equal(
    buildMaintenanceStatePayload({ currentState: 'RETIRED', reason: 'ok' })
      .payload,
    null
  );
  assert.equal(
    buildMaintenanceStatePayload({
      currentState: 'ACTIVE',
      reason: 'x'.repeat(MAINTENANCE_REASON_MAX_LENGTH + 1),
    }).payload,
    null
  );
  assert.equal(
    buildMaintenanceStatePayload({
      currentState: 'ACTIVE',
      reason: 'ok',
      ticketId: 't'.repeat(MAINTENANCE_TICKET_ID_MAX_LENGTH + 1),
    }).payload,
    null
  );

  assert.deepEqual(
    parseMaintenanceStateResponse({
      id: 'node-1',
      name: 'Node 1',
      lifecycle_state: 'MAINTENANCE',
      reason: 'Replace fan',
      ticket_id: 'TK-88',
    }),
    {
      id: 'node-1',
      name: 'Node 1',
      lifecycle_state: 'MAINTENANCE',
      reason: 'Replace fan',
      ticket_id: 'TK-88',
    }
  );

  assert.deepEqual(
    parseMaintenanceStateResponse({
      data: {
        id: 'node-2',
        name: 'Node 2',
        lifecycle_state: 'ACTIVE',
        reason: 'Unlocked',
      },
      meta: { request_id: 'req-1' },
    }),
    {
      id: 'node-2',
      name: 'Node 2',
      lifecycle_state: 'ACTIVE',
      reason: 'Unlocked',
      ticket_id: null,
    }
  );

  assert.equal(parseMaintenanceStateResponse({ id: 'node-1' }), null);
  assert.equal(
    parseMaintenanceStateResponse({
      id: 'node-1',
      name: 'Node 1',
      lifecycle_state: 'UNKNOWN',
      reason: 'Bad state',
    }),
    null
  );
});
