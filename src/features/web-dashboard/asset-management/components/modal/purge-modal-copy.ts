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
      'This node record will be permanently deleted while retaining audit facts, QR history, and placement history. Cannot be undone.',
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
  isMaintenance?: boolean;
  hasPendingOp?: boolean;
}

export function buildPurgeBlockers(input: PurgeBlockerInput): string[] {
  const blockers: string[] = [];

  if (input.entityType === 'site') {
    const active = input.activeRoomCount ?? 0;
    const retired = input.retiredRoomCount ?? 0;
    if (active > 0) {
      blockers.push(
        `${active} active room${active === 1 ? ' remains' : 's remain'} in this site. Delete ${active === 1 ? 'it' : 'them'} first.`
      );
    }
    if (retired > 0) {
      blockers.push(
        `${retired} retired room${retired === 1 ? ' remains' : 's remain'} in this site. Delete ${retired === 1 ? 'it' : 'them'} from Show retired first.`
      );
    }
  } else if (input.entityType === 'room') {
    const activeRacks = input.activeRackCount ?? 0;
    if (activeRacks > 0) {
      blockers.push(
        `${activeRacks} active rack placement${activeRacks === 1 ? ' remains' : 's remain'} in this room. Unplace or move ${activeRacks === 1 ? 'it' : 'all racks'} first.`
      );
    }
  } else if (input.entityType === 'rack') {
    const nodes = input.placedNodeCount ?? 0;
    if (nodes > 0) {
      blockers.push(
        `${nodes} node${nodes === 1 ? ' is' : 's are'} mounted in this rack. Unmap ${nodes === 1 ? 'it' : 'all nodes'} first.`
      );
    }
    if (input.isPlaced) {
      blockers.push(
        'Rack is currently placed in a room. Unplace it before deleting.'
      );
    }
    if (input.hasActiveQr) {
      blockers.push(
        'Rack has an active QR mapping. Deactivate its QR code first.'
      );
    }
  } else if (input.entityType === 'node') {
    if (input.isMaintenance) {
      blockers.push('Node is currently in maintenance and cannot be deleted.');
    }
    if (input.isPlaced) {
      blockers.push(
        'Node is currently placed in a rack. Unmap it before deleting.'
      );
    }
    if (input.hasPendingOp) {
      blockers.push(
        'Node has a pending lifecycle operation. Resolve it from Pending Ops first.'
      );
    }
    if (input.hasActiveQr) {
      blockers.push(
        'Node has an active QR mapping. Deactivate its QR code first.'
      );
    }
  }

  return blockers;
}
