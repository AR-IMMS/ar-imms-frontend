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
      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left min-w-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan ${
        isActive
          ? 'bg-cyan/10 text-cyan border border-cyan/30 font-semibold light:bg-primary/30'
          : 'text-foreground/60 hover:bg-white/3 hover:light:bg-primary/15 hover:text-foreground border border-transparent'
      }`}
    >
      <Cpu className="size-3.5 text-cyan-ice shrink-0" />
      <span className="truncate text-[11px] flex-1">{node.displayName}</span>
    </button>
  );
}
