'use client';

import { useAssetStore } from '@/features/web-dashboard/asset-management/hooks/useAssetStore';
import { Cpu } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { NodeLeaf } from './types';

interface NodeItemProps {
  node: NodeLeaf;
  rackId: string;
}

export function NodeItem({ node, rackId }: NodeItemProps) {
  const router = useRouter();
  const pathname = usePathname();

  const selectedNodeCode = useAssetStore((s) => s.selectedNodeCode);
  const selectedAssetId = useAssetStore((s) => s.selectedAssetId);
  const setSelectedRackId = useAssetStore((s) => s.setSelectedRackId);
  const setSelectedAssetId = useAssetStore((s) => s.setSelectedAssetId);
  const setSelectedNodeCode = useAssetStore((s) => s.setSelectedNodeCode);

  const isActive = selectedNodeCode === node.id || selectedAssetId === node.id;

  const handleNodeClick = () => {
    if (isActive) {
      setSelectedAssetId(null);
      setSelectedNodeCode(null);
      if (pathname.startsWith('/monitoring')) {
        router.push(`/monitoring/${rackId}`);
      }
      return;
    }
    setSelectedRackId(rackId);
    if (pathname.startsWith('/monitoring')) {
      setSelectedAssetId(node.id);
      setSelectedNodeCode(node.id);
      router.push(`/monitoring/${rackId}/${node.id}`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleNodeClick}
      className={`flex min-h-8 w-full min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isActive
          ? 'border-primary/30 bg-primary/10 font-semibold text-foreground'
          : 'border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground'
      }`}
    >
      <Cpu className="size-3.5 shrink-0 text-entity-node" aria-hidden="true" />
      <span className="flex-1 truncate">{node.displayName}</span>
    </button>
  );
}
