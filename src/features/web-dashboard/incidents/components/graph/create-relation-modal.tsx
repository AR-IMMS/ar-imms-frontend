'use client';

import { useState, type FormEvent } from 'react';
import ModalLayout from '@/components/layout/modal-layout';
import { useCreateAssetGraphRelationMutation } from '@/hooks/asset-graph/use-asset-graph-mutations';
import {
  DECLARED_RELATION_KINDS,
  type DeclaredRelationKind,
  type GraphNode,
} from '@/types/asset-graph';
import { useIdempotentKey } from '../../hooks/useIdempotentKey';
import { GRAPH_EDGE_KIND_LABEL } from '../../lib/incident-domain-constants';

export function CreateAssetRelationModal({
  nodes,
  defaultSourceRef,
  onClose,
}: {
  nodes: GraphNode[];
  defaultSourceRef?: string | null;
  onClose: () => void;
}) {
  const [srcAssetRef, setSrcAssetRef] = useState(
    defaultSourceRef ?? nodes[0]?.asset_ref ?? ''
  );
  const [dstAssetRef, setDstAssetRef] = useState(nodes[1]?.asset_ref ?? '');
  const [kind, setKind] = useState<DeclaredRelationKind>('depends_on');
  const [weight, setWeight] = useState('1.0');
  const [error, setError] = useState<string | null>(null);
  const { getKeyFor, resetKey } = useIdempotentKey();
  const mutation = useCreateAssetGraphRelationMutation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const src = srcAssetRef.trim();
    const dst = dstAssetRef.trim();
    const parsedWeight = Number(weight);

    if (!src || !dst) {
      setError('Both source and target asset_ref values are required.');
      return;
    }
    if (src === dst) {
      setError('Source and target asset_ref must be different.');
      return;
    }
    if (Number.isNaN(parsedWeight) || parsedWeight < 0.01 || parsedWeight > 100) {
      setError('Weight must be between 0.01 and 100.');
      return;
    }

    setError(null);
    const idempotencyKey = getKeyFor(
      `relation:${src}:${dst}:${kind}:${parsedWeight}`
    );

    mutation.mutate(
      {
        payload: {
          src_asset_ref: src,
          dst_asset_ref: dst,
          kind,
          weight: parsedWeight,
        },
        idempotencyKey,
      },
      {
        onSuccess: () => {
          resetKey();
          onClose();
        },
      }
    );
  };

  return (
    <ModalLayout
      onClose={onClose}
      isPending={mutation.isPending}
      maxWidth="max-w-lg"
      title="Declare Asset Graph Relation"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
        <div className="space-y-1.5">
          <label
            htmlFor="rel-src-ref"
            className="block text-xs font-medium text-foreground"
          >
            Source Asset Ref *
          </label>
          <input
            id="rel-src-ref"
            list="asset-graph-node-refs"
            value={srcAssetRef}
            onChange={(e) => setSrcAssetRef(e.target.value)}
            placeholder="workload:srv-win-01:edge-worker"
            className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="rel-kind"
              className="block text-xs font-medium text-foreground"
            >
              Relation Kind *
            </label>
            <select
              id="rel-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as DeclaredRelationKind)}
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {DECLARED_RELATION_KINDS.map((opt) => (
                <option key={opt} value={opt}>
                  {GRAPH_EDGE_KIND_LABEL[opt]} ({opt})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="rel-weight"
              className="block text-xs font-medium text-foreground"
            >
              Weight (0.01–100)
            </label>
            <input
              id="rel-weight"
              type="number"
              step="0.01"
              min="0.01"
              max="100"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rel-dst-ref"
            className="block text-xs font-medium text-foreground"
          >
            Target Asset Ref *
          </label>
          <input
            id="rel-dst-ref"
            list="asset-graph-node-refs"
            value={dstAssetRef}
            onChange={(e) => setDstAssetRef(e.target.value)}
            placeholder="asset:srv-win-01"
            className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <datalist id="asset-graph-node-refs">
          {nodes.map((n) => (
            <option key={n.asset_ref} value={n.asset_ref}>
              {n.name} ({n.kind})
            </option>
          ))}
        </datalist>

        {error ? (
          <p role="alert" className="text-xs text-critical">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface-2 px-4 text-xs font-medium text-foreground hover:bg-surface-3 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? 'Saving…' : 'Declare Relation'}
          </button>
        </div>
      </form>
    </ModalLayout>
  );
}
