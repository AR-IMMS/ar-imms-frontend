import type { GraphNode } from '../../../../types/asset-graph';

/** Finds the Asset Graph node corresponding to a physical asset or linked Fleet agent. */
export function matchGraphNodeForAsset(
  nodes: readonly GraphNode[] | undefined,
  assetId: string,
  agentId?: string | null
): GraphNode | null {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return null;
  }

  const normalizedAssetId = assetId.trim();
  if (normalizedAssetId) {
    const byAssetId = nodes.find((node) => node.asset_id === normalizedAssetId);
    if (byAssetId) {
      return byAssetId;
    }
  }

  const normalizedAgentId = agentId?.trim() ?? '';
  if (normalizedAgentId) {
    const byAgentNode = nodes.find(
      (node) => node.agent_id === normalizedAgentId && node.kind === 'NODE'
    );
    if (byAgentNode) {
      return byAgentNode;
    }

    return nodes.find((node) => node.agent_id === normalizedAgentId) ?? null;
  }

  return null;
}
