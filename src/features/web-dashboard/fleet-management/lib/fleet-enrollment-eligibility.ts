import type { AssetApiAsset, AssetApiReference } from '@/types/assets';
import type { FleetAgent } from '@/types/fleet-inventory';

export interface EnrollmentEligibilityResult {
  eligible: boolean;
  reasons: string[];
  needsAssetManagement?: boolean;
}

type OrdinaryEnrollAssetInput = Pick<
  AssetApiAsset,
  'name' | 'asset_type' | 'lifecycle_state' | 'current_placement' | 'agent_id'
>;

type TargetedReEnrollAssetInput = Pick<
  AssetApiReference,
  'name' | 'lifecycle_state' | 'current_placement' | 'agent_id'
>;

export interface TargetedReEnrollEligibilityInput {
  agent: Pick<FleetAgent, 'agent_id' | 'trust_status' | 'asset_association'>;
  nodeId: string | null;
  asset?: TargetedReEnrollAssetInput | null;
  assetErrorStatus?: number | null;
}

export function evaluateOrdinaryEnrollEligibility(
  asset: OrdinaryEnrollAssetInput | null | undefined
): EnrollmentEligibilityResult {
  if (!asset) {
    return {
      eligible: false,
      reasons: ['Selected node could not be loaded.'],
    };
  }

  const reasons: string[] = [];
  let needsAssetManagement = false;

  if (asset.asset_type !== 'NODE') {
    reasons.push('Only NODE assets can enroll a telemetry agent.');
  }

  if (asset.lifecycle_state !== 'ACTIVE') {
    reasons.push(
      `Node "${asset.name}" is currently ${asset.lifecycle_state}. Only ACTIVE nodes can be enrolled.`
    );
    needsAssetManagement = true;
  }

  if (!asset.current_placement) {
    reasons.push(
      `Node "${asset.name}" is not placed in a rack. Place it in Asset Management before enrolling.`
    );
    needsAssetManagement = true;
  }

  if (asset.agent_id) {
    reasons.push(
      `Node "${asset.name}" already has an active bound agent (${asset.agent_id}). Revoke the existing agent before enrolling a new one.`
    );
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    ...(needsAssetManagement ? { needsAssetManagement: true } : {}),
  };
}

export function evaluateTargetedReEnrollEligibility(
  input: TargetedReEnrollEligibilityInput
): EnrollmentEligibilityResult {
  const { agent, nodeId, asset, assetErrorStatus } = input;
  const reasons: string[] = [];
  let needsAssetManagement = false;

  if (agent.trust_status !== 'REVOKED') {
    reasons.push('Only REVOKED agents can be re-enrolled.');
  }

  if (agent.asset_association?.association_status === 'ACTIVE') {
    reasons.push(
      'Agent still has an active asset association and does not need re-enrollment.'
    );
  }

  if (!nodeId) {
    reasons.push(
      'This agent has no associated node history and cannot be re-enrolled.'
    );
  } else if (assetErrorStatus === 404) {
    reasons.push(
      'The associated node no longer exists (it may have been purged).'
    );
  } else if (assetErrorStatus === 403) {
    reasons.push('You lack asset:read permission to verify node eligibility.');
  } else if (asset) {
    if (asset.lifecycle_state !== 'ACTIVE') {
      reasons.push(
        `Node "${asset.name}" is currently ${asset.lifecycle_state}. Restore it to ACTIVE in Asset Management before re-enrolling.`
      );
      needsAssetManagement = true;
    }

    if (!asset.current_placement) {
      reasons.push(
        `Node "${asset.name}" is currently unplaced. Place it in a rack in Asset Management before re-enrolling.`
      );
      needsAssetManagement = true;
    }

    if (asset.agent_id) {
      reasons.push(
        `Node "${asset.name}" already has an active bound agent (${asset.agent_id}). Revoke it before re-enrolling this agent.`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    ...(needsAssetManagement ? { needsAssetManagement: true } : {}),
  };
}

export function isNodeQuickEligible(asset: OrdinaryEnrollAssetInput): boolean {
  return evaluateOrdinaryEnrollEligibility(asset).eligible;
}

export function sortNodesForEnrollment<T extends OrdinaryEnrollAssetInput>(
  assets: readonly T[]
): T[] {
  return [...assets].sort((a, b) => {
    const aEligible = isNodeQuickEligible(a) ? 0 : 1;
    const bEligible = isNodeQuickEligible(b) ? 0 : 1;
    if (aEligible !== bEligible) {
      return aEligible - bEligible;
    }
    return a.name.localeCompare(b.name);
  });
}
