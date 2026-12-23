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

const {
  evaluateOrdinaryEnrollEligibility,
  evaluateTargetedReEnrollEligibility,
  sortNodesForEnrollment,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-enrollment-eligibility.ts'
);

const {
  buildReEnrollCliCommand,
  filterInvitationsForAgent,
  filterInvitationsForNode,
  findActivePendingInvitation,
  getNextInvitationExpiryDelayMs,
  resolveEffectiveInvitationStatus,
} = await import(
  '../src/features/web-dashboard/fleet-management/lib/fleet-invitation-utils.ts'
);

test('evaluateOrdinaryEnrollEligibility validates node lifecycle, placement, and binding', () => {
  assert.equal(evaluateOrdinaryEnrollEligibility(null).eligible, false);

  const valid = evaluateOrdinaryEnrollEligibility({
    name: 'srv-01',
    asset_type: 'NODE',
    lifecycle_state: 'ACTIVE',
    current_placement: { rack_id: 'rack-1', u_position: 4 },
    agent_id: null,
  });
  assert.equal(valid.eligible, true);
  assert.deepEqual(valid.reasons, []);

  const retired = evaluateOrdinaryEnrollEligibility({
    name: 'srv-02',
    asset_type: 'NODE',
    lifecycle_state: 'RETIRED',
    current_placement: null,
    agent_id: null,
  });
  assert.equal(retired.eligible, false);
  assert.equal(retired.needsAssetManagement, true);
  assert.equal(retired.reasons.length, 2);

  const maintenance = evaluateOrdinaryEnrollEligibility({
    name: 'srv-03',
    asset_type: 'NODE',
    lifecycle_state: 'MAINTENANCE',
    current_placement: { rack_id: 'rack-1', u_position: 2 },
    agent_id: null,
  });
  assert.equal(maintenance.eligible, false);
  assert.equal(maintenance.needsAssetManagement, true);
  assert.match(maintenance.reasons[0], /MAINTENANCE/);

  const alreadyBound = evaluateOrdinaryEnrollEligibility({
    name: 'srv-04',
    asset_type: 'NODE',
    lifecycle_state: 'ACTIVE',
    current_placement: { rack_id: 'rack-1', u_position: 1 },
    agent_id: 'agent-1',
  });
  assert.equal(alreadyBound.eligible, false);
  assert.equal(alreadyBound.needsAssetManagement, undefined);
  assert.match(alreadyBound.reasons[0], /already has an active bound agent/i);
});

test('evaluateTargetedReEnrollEligibility validates revoked agent and node state', () => {
  const revokedAgent = {
    agent_id: '11111111-1111-4111-8111-111111111111',
    trust_status: 'REVOKED',
    asset_association: {
      asset_association_id: 'fleet:1',
      association_status: 'REVOKED',
    },
  };

  const eligible = evaluateTargetedReEnrollEligibility({
    agent: revokedAgent,
    nodeId: 'node-1',
    asset: {
      name: 'srv-01',
      lifecycle_state: 'ACTIVE',
      current_placement: { rack_id: 'rack-1', u_position: 10 },
      agent_id: null,
    },
  });
  assert.equal(eligible.eligible, true);

  const purged = evaluateTargetedReEnrollEligibility({
    agent: revokedAgent,
    nodeId: 'node-1',
    asset: null,
    assetErrorStatus: 404,
  });
  assert.equal(purged.eligible, false);
  assert.match(purged.reasons[0], /no longer exists/i);

  const forbidden = evaluateTargetedReEnrollEligibility({
    agent: revokedAgent,
    nodeId: 'node-1',
    asset: null,
    assetErrorStatus: 403,
  });
  assert.equal(forbidden.eligible, false);
  assert.match(forbidden.reasons[0], /asset:read/i);

  const missingNode = evaluateTargetedReEnrollEligibility({
    agent: revokedAgent,
    nodeId: null,
    asset: null,
  });
  assert.equal(missingNode.eligible, false);
  assert.match(missingNode.reasons[0], /no associated node history/i);

  const activeAgent = evaluateTargetedReEnrollEligibility({
    agent: {
      agent_id: '22222222-2222-4222-8222-222222222222',
      trust_status: 'ACTIVE',
      asset_association: {
        asset_association_id: 'fleet:2',
        association_status: 'ACTIVE',
      },
    },
    nodeId: 'node-1',
    asset: {
      name: 'srv-01',
      lifecycle_state: 'ACTIVE',
      current_placement: { rack_id: 'rack-1', u_position: 10 },
      agent_id: '22222222-2222-4222-8222-222222222222',
    },
  });
  assert.equal(activeAgent.eligible, false);
  assert.equal(activeAgent.reasons.length, 3);
});

test('sortNodesForEnrollment puts eligible nodes first and sorts alphabetically', () => {
  const sorted = sortNodesForEnrollment([
    {
      name: 'zeta-unplaced',
      asset_type: 'NODE',
      lifecycle_state: 'ACTIVE',
      current_placement: null,
      agent_id: null,
    },
    {
      name: 'beta-ready',
      asset_type: 'NODE',
      lifecycle_state: 'ACTIVE',
      current_placement: { rack_id: 'r1', u_position: 2 },
      agent_id: null,
    },
    {
      name: 'alpha-ready',
      asset_type: 'NODE',
      lifecycle_state: 'ACTIVE',
      current_placement: { rack_id: 'r1', u_position: 1 },
      agent_id: null,
    },
  ]);

  assert.deepEqual(
    sorted.map((item) => item.name),
    ['alpha-ready', 'beta-ready', 'zeta-unplaced']
  );
});

test('resolveEffectiveInvitationStatus transitions PENDING to EXPIRED at expires_at', () => {
  const now = Date.parse('2026-12-23T12:00:00.000Z');
  assert.equal(
    resolveEffectiveInvitationStatus(
      { status: 'PENDING', expires_at: '2026-12-23T12:00:01.000Z' },
      now
    ),
    'PENDING'
  );
  assert.equal(
    resolveEffectiveInvitationStatus(
      { status: 'PENDING', expires_at: '2026-12-23T12:00:00.000Z' },
      now
    ),
    'EXPIRED'
  );
  assert.equal(
    resolveEffectiveInvitationStatus(
      { status: 'PENDING', expires_at: '2026-12-23T11:50:00.000Z' },
      now
    ),
    'EXPIRED'
  );
  assert.equal(
    resolveEffectiveInvitationStatus(
      { status: 'CANCELLED', expires_at: '2026-12-23T11:50:00.000Z' },
      now
    ),
    'CANCELLED'
  );
  assert.equal(
    resolveEffectiveInvitationStatus(
      { status: 'REDEEMED', expires_at: '2026-12-23T11:50:00.000Z' },
      now
    ),
    'REDEEMED'
  );
});

test('getNextInvitationExpiryDelayMs picks the earliest active PENDING expiry', () => {
  const now = Date.parse('2026-12-23T12:00:00.000Z');
  assert.equal(
    getNextInvitationExpiryDelayMs(
      [
        { status: 'CANCELLED', expires_at: '2026-12-23T12:00:02.000Z' },
        { status: 'PENDING', expires_at: '2026-12-23T11:59:00.000Z' },
      ],
      now
    ),
    null
  );
  assert.equal(
    getNextInvitationExpiryDelayMs(
      [
        { status: 'PENDING', expires_at: '2026-12-23T12:01:00.000Z' },
        { status: 'PENDING', expires_at: '2026-12-23T12:00:05.000Z' },
      ],
      now
    ),
    5_100
  );
});

test('invitation scoping and active pending lookup work per agent and node', () => {
  const now = Date.parse('2026-12-23T12:00:00.000Z');
  const invitations = [
    {
      invitation_id: 'inv-other',
      node_id: 'node-2',
      target_agent_id: 'agent-2',
      status: 'PENDING',
      expires_at: '2026-12-23T12:10:00.000Z',
    },
    {
      invitation_id: 'inv-expired',
      node_id: 'node-1',
      target_agent_id: 'agent-1',
      status: 'PENDING',
      expires_at: '2026-12-23T11:55:00.000Z',
    },
    {
      invitation_id: 'inv-node-ordinary',
      node_id: 'node-1',
      status: 'PENDING',
      expires_at: '2026-12-23T12:08:00.000Z',
    },
    {
      invitation_id: 'inv-agent-case',
      node_id: 'node-1',
      target_agent_id: 'AGENT-1',
      status: 'CANCELLED',
      expires_at: '2026-12-23T12:10:00.000Z',
    },
  ];

  const scopedForAgent = filterInvitationsForAgent(
    invitations,
    'agent-1',
    'node-1'
  );
  assert.deepEqual(
    scopedForAgent.map((item) => item.invitation_id),
    ['inv-expired', 'inv-node-ordinary', 'inv-agent-case']
  );
  assert.equal(
    findActivePendingInvitation(scopedForAgent, now)?.invitation_id,
    'inv-node-ordinary'
  );
  assert.deepEqual(
    filterInvitationsForNode(invitations, 'node-2').map(
      (item) => item.invitation_id
    ),
    ['inv-other']
  );
});

test('buildReEnrollCliCommand returns OS-specific re-enroll commands without install scripts', () => {
  const linux = buildReEnrollCliCommand('linux', ' tok-123 ');
  assert.equal(
    linux,
    'export AR_IMMS_FLEET_INVITATION_TOKEN="tok-123"\nsudo -E agentctl enroll --re-enroll'
  );
  assert.doesNotMatch(linux, /install\.sh/);

  const windows = buildReEnrollCliCommand('windows', ' tok-123 ');
  assert.equal(
    windows,
    '$env:AR_IMMS_FLEET_INVITATION_TOKEN = "tok-123"\nagentctl.exe enroll --re-enroll'
  );
  assert.doesNotMatch(windows, /install\.ps1/);
});
