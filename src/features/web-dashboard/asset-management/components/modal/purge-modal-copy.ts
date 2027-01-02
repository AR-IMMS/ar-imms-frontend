import type { PurgeEntityType } from '../../hooks/asset-store.types';

export interface PurgeEntityMeta {
  label: string;
  uppercaseLabel: string;
  warningText: string;
  successLabel: string;
}

export const PURGE_ENTITY_META: Record<PurgeEntityType, PurgeEntityMeta> = {
  site: {
    label: 'site',
    uppercaseLabel: 'SITE',
    warningText:
      'This site record will be permanently deleted. This action cannot be undone and never cascades to rooms.',
    successLabel: 'Site',
  },
  room: {
    label: 'room',
    uppercaseLabel: 'ROOM',
    warningText:
      'This room record will be permanently deleted while retaining rack-location history and audit facts. Cannot be undone.',
    successLabel: 'Room',
  },
  rack: {
    label: 'rack',
    uppercaseLabel: 'RACK',
    warningText:
      'This rack record will be permanently deleted while retaining QR and location history. Cannot be undone.',
    successLabel: 'Rack',
  },
  node: {
    label: 'node',
    uppercaseLabel: 'NODE',
    warningText:
      'This node record will be permanently deleted while retaining audit facts, QR history, and placement history. Any active Fleet Agent binding or pending enrollment invitations will also be revoked. Cannot be undone.',
    successLabel: 'Node',
  },
};

export interface PurgeBlockerInput {
  entityType: PurgeEntityType;
  activeRoomCount?: number;
  retiredRoomCount?: number;
  activeRackCount?: number;
  isPlaced?: boolean;
  placedNodeCount?: number;
  hasActiveQr?: boolean;
  hasBoundAgent?: boolean;
  isMaintenance?: boolean;
}

export interface PurgeActionPlan {
  hardBlockers: string[];
  autoDetachReasons: string[];
  needsUnplaceRoomRacks: boolean;
  needsUnmapRackNodes: boolean;
  needsUnplaceSelf: boolean;
  needsDeactivateQr: boolean;
  confirmLabel: string;
}

export function buildPurgeActionPlan(
  input: PurgeBlockerInput
): PurgeActionPlan {
  const hardBlockers: string[] = [];
  const autoDetachReasons: string[] = [];
  let needsUnplaceRoomRacks = false;
  let needsUnmapRackNodes = false;
  let needsUnplaceSelf = false;
  let needsDeactivateQr = false;
  let confirmLabel = 'Delete permanently';

  if (input.entityType === 'site') {
    const active = input.activeRoomCount ?? 0;
    const retired = input.retiredRoomCount ?? 0;
    if (active > 0) {
      hardBlockers.push(
        `${active} active room${active === 1 ? ' remains' : 's remain'} in this site. Delete ${active === 1 ? 'it' : 'them'} first.`
      );
    }
    if (retired > 0) {
      hardBlockers.push(
        `${retired} retired room${retired === 1 ? ' remains' : 's remain'} in this site. Delete ${retired === 1 ? 'it' : 'them'} from Show retired first.`
      );
    }
  } else if (input.entityType === 'room') {
    const activeRacks = input.activeRackCount ?? 0;
    if (activeRacks > 0) {
      needsUnplaceRoomRacks = true;
      autoDetachReasons.push(
        `${activeRacks} rack${activeRacks === 1 ? '' : 's'} will be unplaced to Archived Store (not deleted) before deleting this room.`
      );
      confirmLabel = 'Unplace all & Delete permanently';
    }
  } else if (input.entityType === 'rack') {
    const nodes = input.placedNodeCount ?? 0;
    if (nodes > 0) {
      needsUnmapRackNodes = true;
      autoDetachReasons.push(
        `${nodes} mounted node${nodes === 1 ? '' : 's'} will be unmapped to Archived Store (not deleted).`
      );
    }
    if (input.isPlaced) {
      needsUnplaceSelf = true;
      autoDetachReasons.push('Rack will be unplaced from its current room.');
    }
    if (input.hasActiveQr) {
      needsDeactivateQr = true;
      autoDetachReasons.push('Rack active QR mapping will be deactivated.');
    }

    const hasPlacementWork = needsUnmapRackNodes || needsUnplaceSelf;
    if (hasPlacementWork && needsDeactivateQr) {
      confirmLabel = 'Unplace, Deactivate & Delete';
    } else if (needsDeactivateQr) {
      confirmLabel = 'Deactivate & Delete permanently';
    } else if (needsUnmapRackNodes) {
      confirmLabel = 'Unplace all & Delete permanently';
    } else if (needsUnplaceSelf) {
      confirmLabel = 'Unplace & Delete permanently';
    }
  } else if (input.entityType === 'node') {
    if (input.isMaintenance) {
      hardBlockers.push(
        'Node is currently in maintenance and cannot be deleted.'
      );
    }
    if (input.isPlaced) {
      needsUnplaceSelf = true;
      autoDetachReasons.push('Node will be unmapped from its current rack.');
    }
    if (input.hasActiveQr) {
      needsDeactivateQr = true;
      autoDetachReasons.push('Node active QR mapping will be deactivated.');
    }
    if (input.hasBoundAgent) {
      autoDetachReasons.push(
        'Bound Fleet Agent will be permanently revoked and disconnected.'
      );
    }

    if (hardBlockers.length === 0) {
      if (needsUnplaceSelf && needsDeactivateQr) {
        confirmLabel = 'Unmap, Deactivate & Delete';
      } else if (needsDeactivateQr) {
        confirmLabel = 'Deactivate & Delete permanently';
      } else if (needsUnplaceSelf) {
        confirmLabel = 'Unmap & Delete permanently';
      }
    }
  }

  return {
    hardBlockers,
    autoDetachReasons,
    needsUnplaceRoomRacks,
    needsUnmapRackNodes,
    needsUnplaceSelf,
    needsDeactivateQr,
    confirmLabel,
  };
}

export function buildPurgeBlockers(input: PurgeBlockerInput): string[] {
  const plan = buildPurgeActionPlan(input);
  return [...plan.hardBlockers, ...plan.autoDetachReasons];
}
