import type { LifecycleModalState } from '../../hooks/asset-store.types';

export type LifecycleActionType = NonNullable<LifecycleModalState>['action'];

export interface LifecycleCopySpec {
  actionLabel: string;
  heading: string;
  description: string;
  confirmLabel: string;
  tone: 'critical' | 'amber' | 'restore';
}

export function getLifecycleCopy(
  action: LifecycleActionType,
  options: {
    isPlaced?: boolean;
    placedNodeCount?: number;
    hasBoundAgent?: boolean;
  }
): LifecycleCopySpec {
  const isNodeBlocked = action === 'retire-node' && options.isPlaced === true;
  const hasNodesInRack =
    action === 'retire-rack' && (options.placedNodeCount ?? 0) > 0;
  const isRackUnplaceRequired =
    action === 'retire-rack' && options.isPlaced === true && !hasNodesInRack;

  switch (action) {
    case 'unplace-rack':
      return {
        actionLabel: 'UNPLACE RACK',
        heading: 'Unplace this rack?',
        description:
          'The rack will be removed from the room floor grid and moved to Archived Store while keeping its location history.',
        confirmLabel: 'UNPLACE RACK',
        tone: 'amber',
      };
    case 'retire-rack':
      if (hasNodesInRack) {
        const n = options.placedNodeCount ?? 0;
        return {
          actionLabel: 'RETIRE RACK',
          heading: 'Rack still contains mounted nodes',
          description: `This rack currently holds ${n} node${n === 1 ? '' : 's'}. Clicking "Unplace all & Retire" unmaps ${n === 1 ? 'it' : 'all listed nodes'} to Archived Store (without deleting ${n === 1 ? 'it' : 'them'})${options.isPlaced ? ', unplaces the rack from its room,' : ''} and then retires the rack.`,
          confirmLabel: 'Unplace all & Retire',
          tone: 'critical',
        };
      }
      if (isRackUnplaceRequired) {
        return {
          actionLabel: 'RETIRE RACK',
          heading: 'Unplace required before retiring',
          description:
            'This rack is still placed on a room grid. Direct retirement is blocked until unplaced, or you can unplace and retire it in one sequence below.',
          confirmLabel: 'RETIRE RACK',
          tone: 'critical',
        };
      }
      return {
        actionLabel: 'RETIRE RACK',
        heading: 'Retire this rack?',
        description:
          'Retired racks move to the Retired Assets tab and can be restored anytime later.',
        confirmLabel: 'RETIRE RACK',
        tone: 'critical',
      };
    case 'unretire-rack':
      return {
        actionLabel: 'RESTORE RACK',
        heading: 'Restore this retired rack?',
        description:
          'The rack will return to ACTIVE (unplaced) state in Archived Store so it can be placed onto a room floor grid.',
        confirmLabel: 'RESTORE RACK',
        tone: 'restore',
      };
    case 'unmap-node':
      return {
        actionLabel: 'UNMAP NODE',
        heading: 'Unmap this node?',
        description:
          'The node will be detached from its rack U-slot and moved to Archived Store while keeping placement history.',
        confirmLabel: 'UNMAP NODE',
        tone: 'amber',
      };
    case 'unretire-node':
      return {
        actionLabel: 'RESTORE NODE',
        heading: 'Restore this retired node?',
        description:
          'Restores node lifecycle state to ACTIVE (unplaced) so it can be mounted in a rack.',
        confirmLabel: 'RESTORE NODE',
        tone: 'restore',
      };
    case 'unretire-room':
      return {
        actionLabel: 'RESTORE ROOM',
        heading: 'Restore this retired room?',
        description:
          'The room will return to ACTIVE state with its grid layout and history intact and become your active room.',
        confirmLabel: 'RESTORE ROOM',
        tone: 'restore',
      };
    case 'retire-node':
    default:
      if (isNodeBlocked) {
        return {
          actionLabel: 'RETIRE NODE',
          heading: 'Unmap required before retiring',
          description: `This node is currently placed in a rack. Direct retirement is blocked until it is unmapped, or you can unmap and retire it in one sequence below.${
            options.hasBoundAgent
              ? ' Its currently bound Fleet Agent will be permanently revoked and disconnected.'
              : ' Any active Fleet Agent binding will be permanently revoked.'
          }`,
          confirmLabel: 'RETIRE NODE',
          tone: 'critical',
        };
      }
      return {
        actionLabel: 'RETIRE NODE',
        heading: 'Retire this node?',
        description: `Retired nodes move to the Retired Assets tab, retain placement history, and can be restored anytime later.${
          options.hasBoundAgent
            ? ' Retiring permanently revokes and disconnects the bound Fleet Agent.'
            : ' Any active Fleet Agent binding is permanently revoked.'
        }`,
        confirmLabel: 'RETIRE NODE',
        tone: 'critical',
      };
  }
}
