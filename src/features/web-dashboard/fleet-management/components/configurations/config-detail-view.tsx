'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  GitCompareArrows,
  History,
  Pencil,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  useFleetConfigurationQuery,
  useFleetConfigurationRevisionsQuery,
  useFleetRevisionQuery,
} from '@/hooks/fleet/use-fleet-config-queries';
import { useFleetPermissions } from '@/hooks/fleet/use-fleet-permissions';
import { useFleetDeploymentListQuery } from '@/hooks/fleet/use-fleet-rollout-queries';
import { useFleetStore } from '../../hooks/useFleetStore';
import {
  FLEET_DEPLOYMENTS_PAGE_LIMIT,
  FLEET_DEPLOYMENT_STATUS_LABEL,
} from '../../lib/fleet-constants';
import { extractDeploymentCounts } from '../../lib/fleet-deployment-utils';
import {
  FLEET_ROUTES,
  formatFleetTimestamp,
} from '../../lib/fleet-ui-constants';
import { NewDeploymentWizardModal } from '../deployments/new-deployment-wizard-modal';
import { FleetActorIdentity } from '../shared/fleet-actor-identity';
import {
  FleetErrorState,
  FleetTableSkeleton,
} from '../shared/fleet-state-views';
import {
  FleetOsBadge,
  FleetRevisionSourceBadge,
} from '../shared/fleet-status-badge';
import { ConfigEditMetadataModal } from './config-edit-metadata-modal';
import { ConfigPipelineGraphTab } from './config-pipeline-graph-tab';
import { ConfigRawYamlTab } from './config-raw-yaml-tab';
import { ConfigRolloutHistoryTab } from './config-rollout-history-tab';
import { ConfigVersionCompareModal } from './config-version-compare-modal';
import { ConfigVersionHistoryTab } from './config-version-history-tab';
import { RevisionCompatibilityModal } from './revision-compatibility-modal';

type ConfigDetailTab = 'graph' | 'yaml' | 'versions' | 'rollouts';

const SECONDARY_BTN =
  'inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-2/70 px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function LastRolloutPill({
  status,
  converged,
  total,
  onClick,
}: {
  status: string;
  converged: number;
  total: number;
  onClick: () => void;
}) {
  let tone = 'border-border bg-surface-2 text-muted-foreground';
  let dot = 'bg-muted-foreground';
  const statusLabel =
    status in FLEET_DEPLOYMENT_STATUS_LABEL
      ? FLEET_DEPLOYMENT_STATUS_LABEL[
          status as keyof typeof FLEET_DEPLOYMENT_STATUS_LABEL
        ]
      : status;
  let label =
    status === 'SCHEDULED'
      ? `${statusLabel} (${total} targets)`
      : `${statusLabel} (${converged}/${total})`;

  if (status === 'COMPLETED') {
    tone = 'border-neon-green/35 bg-neon-green/10 text-neon-green';
    dot = 'bg-neon-green';
  } else if (status === 'IN_PROGRESS' || status === 'PAUSED') {
    tone = 'border-amber/35 bg-amber/10 text-amber';
    dot = 'bg-amber';
  } else if (status === 'COMPLETED_WITH_FAILURES' || status === 'ROLLED_BACK') {
    tone = 'border-critical/35 bg-critical/10 text-critical';
    dot = 'bg-critical';
  } else if (status === 'CANCELLED') {
    tone = 'border-border bg-surface-2 text-muted-foreground';
    dot = 'bg-muted-foreground';
  } else if (status === 'SCHEDULED') {
    tone = 'border-sky-500/35 bg-sky-500/10 text-sky-400 light:text-sky-700';
    dot = 'bg-sky-400 light:bg-sky-600';
  } else {
    label = status;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-opacity hover:opacity-90 ${tone}`}
    >
      <span
        className={`size-1.5 rounded-full ${dot} ${
          status === 'IN_PROGRESS' ? 'animate-pulse' : ''
        }`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </button>
  );
}

interface ConfigDetailViewProps {
  configId: string;
  requestedRevisionId?: string | null;
}

export function ConfigDetailView({
  configId,
  requestedRevisionId,
}: ConfigDetailViewProps) {
  const router = useRouter();
  const { canReadFleet, canWriteFleetConfig, canExecuteRollout } =
    useFleetPermissions();
  const setSelectedDeploymentId = useFleetStore(
    (s) => s.setSelectedDeploymentId
  );

  const [activeTab, setActiveTab] = useState<ConfigDetailTab>('graph');
  const [editMetaOpen, setEditMetaOpen] = useState(false);
  const [compatOpen, setCompatOpen] = useState(false);
  const [compareState, setCompareState] = useState<{
    baseId: string;
    targetId: string;
  } | null>(null);
  const [deployRevisionId, setDeployRevisionId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const configQuery = useFleetConfigurationQuery(configId, canReadFleet);
  const config = configQuery.data?.data;

  const trimmedRequestedRev = requestedRevisionId?.trim() || null;
  const isViewingHistorical = Boolean(
    config &&
    trimmedRequestedRev &&
    trimmedRequestedRev !== config.latest_revision.revision_id
  );

  const historicalRevQuery = useFleetRevisionQuery(
    trimmedRequestedRev ?? '',
    Boolean(canReadFleet && isViewingHistorical && trimmedRequestedRev)
  );
  const revisionsPreviewQuery = useFleetConfigurationRevisionsQuery(
    configId,
    { limit: 2 },
    canReadFleet
  );
  const deploymentsPreviewQuery = useFleetDeploymentListQuery(
    { config_id: configId, limit: FLEET_DEPLOYMENTS_PAGE_LIMIT },
    canReadFleet
  );

  useEffect(() => {
    if (!copiedHash) return;
    const timer = window.setTimeout(() => setCopiedHash(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copiedHash]);

  if (!canReadFleet) {
    return (
      <div className="p-6">
        <p
          role="alert"
          className="rounded-lg border border-border bg-surface-1 p-6 text-sm text-muted-foreground"
        >
          You do not have permission to view configuration details.
        </p>
      </div>
    );
  }

  if (configQuery.isError) {
    return (
      <div className="space-y-4 p-6">
        <Link
          href={FLEET_ROUTES.configurations}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Configuration Library</span>
        </Link>
        <div className="rounded-lg border border-border bg-surface-1">
          <FleetErrorState
            error={configQuery.error}
            fallbackMessage="Unable to load configuration details."
            onRetry={() => void configQuery.refetch()}
            isRetrying={configQuery.isFetching}
          />
        </div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="p-6">
        <FleetTableSkeleton rows={6} />
      </div>
    );
  }

  const latestRevision = config.latest_revision;
  const historicalRevision = isViewingHistorical
    ? historicalRevQuery.data?.data
    : null;
  const activeRevision = historicalRevision ?? latestRevision;
  const activeVersion = historicalRevision
    ? (historicalRevision.version ?? null)
    : latestRevision.version;
  const activeChangeNote = historicalRevision
    ? (historicalRevision.change_note ?? historicalRevision.description ?? null)
    : latestRevision.change_note;

  const recentDeployments = deploymentsPreviewQuery.data?.data ?? [];
  const latestDeployment = recentDeployments[0] ?? null;
  const latestDeploymentCounts = latestDeployment
    ? extractDeploymentCounts(
        latestDeployment.summary,
        latestDeployment.total_targets
      )
    : null;
  const rolloutCountLabel = deploymentsPreviewQuery.data
    ? deploymentsPreviewQuery.data.pagination.next_cursor
      ? `${recentDeployments.length}+`
      : String(recentDeployments.length)
    : null;

  const previousRevisionId =
    revisionsPreviewQuery.data?.data.find(
      (r) => r.revision_id !== latestRevision.revision_id
    )?.revision_id ?? '';

  function openCompareFor(revisionId: string) {
    if (revisionId === latestRevision.revision_id) {
      setCompareState({
        baseId: previousRevisionId || revisionId,
        targetId: revisionId,
      });
      return;
    }
    setCompareState({
      baseId: revisionId,
      targetId: latestRevision.revision_id,
    });
  }

  function handleSelectVersion(revisionId: string) {
    if (revisionId === latestRevision.revision_id) {
      router.push(FLEET_ROUTES.configurationDetail(configId));
    } else {
      router.push(FLEET_ROUTES.configurationDetail(configId, revisionId));
    }
    setActiveTab('graph');
  }

  async function handleCopyHash(hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(true);
    } catch {
      setCopiedHash(false);
    }
  }

  return (
    <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden bg-background">
      <div className="shrink-0 border-b border-border bg-surface-1 px-5 py-2.5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          <Link
            href={FLEET_ROUTES.configurations}
            className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Configuration Library</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-mono font-medium text-foreground">
            {config.name}
          </span>
        </nav>
      </div>

      <header className="shrink-0 border-b border-border bg-surface-1/80 px-5 pt-4">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-3.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-mono text-xl font-semibold tracking-tight text-foreground">
                {config.name}
              </h1>
              <span className="inline-flex items-center rounded border border-primary/35 bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-primary">
                {activeVersion !== null ? `v${activeVersion}` : 'rev'}
              </span>
              {canWriteFleetConfig ? (
                <button
                  type="button"
                  onClick={() => setEditMetaOpen(true)}
                  aria-label="Edit configuration metadata"
                  title="Edit name and description"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {config.description ? (
              <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
                {config.description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCompatOpen(true)}
              className={SECONDARY_BTN}
            >
              <ShieldCheck
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              <span>Check Compatibility</span>
            </button>
            <button
              type="button"
              onClick={() => openCompareFor(activeRevision.revision_id)}
              className={SECONDARY_BTN}
            >
              <GitCompareArrows className="size-3.5" aria-hidden="true" />
              <span>Compare</span>
            </button>
            {canWriteFleetConfig ? (
              <Link
                href={FLEET_ROUTES.configurationEdit(config.config_id)}
                className={SECONDARY_BTN}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Link>
            ) : null}
            {canExecuteRollout ? (
              <button
                type="button"
                onClick={() => setDeployRevisionId(activeRevision.revision_id)}
                className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Rocket className="size-3.5" aria-hidden="true" />
                <span>Deploy</span>
              </button>
            ) : null}
          </div>
        </div>

        <dl className="mb-3 flex flex-col divide-y divide-border/70 overflow-hidden rounded-lg border border-border/80 bg-background/60 md:flex-row md:divide-x md:divide-y-0">
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Revision
            </dt>
            <dd className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold tabular-nums text-foreground">
                {activeVersion !== null ? `v${activeVersion}` : 'rev'}
              </span>
              <span className="text-muted-foreground/60">/</span>
              <span
                title={activeRevision.sha256}
                className="tabular-nums text-foreground/90"
              >
                {activeRevision.sha256.slice(0, 7)}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyHash(activeRevision.sha256)}
                aria-label="Copy SHA-256 hash"
                title={copiedHash ? 'Copied' : 'Copy full SHA-256'}
                className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                {copiedHash ? (
                  <Check
                    className="size-3 text-neon-green"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
              </button>
            </dd>
          </div>

          <div className="flex shrink-0 flex-col justify-center gap-1 px-4 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Platform
            </dt>
            <dd className="flex items-center">
              <FleetOsBadge os={config.platform} />
            </dd>
          </div>

          <div className="flex shrink-0 flex-col justify-center gap-1 px-4 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Source
            </dt>
            <dd className="flex items-center">
              <FleetRevisionSourceBadge source={activeRevision.source} />
            </dd>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Created
            </dt>
            <dd className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <FleetActorIdentity
                actorId={activeRevision.created_by}
                layout="compact"
              />
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {formatFleetTimestamp(activeRevision.created_at)}
              </span>
            </dd>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Last Rollout
            </dt>
            <dd className="flex items-center">
              {latestDeployment && latestDeploymentCounts ? (
                <LastRolloutPill
                  status={latestDeployment.status}
                  converged={latestDeploymentCounts.converged}
                  total={latestDeploymentCounts.total}
                  onClick={() => setActiveTab('rollouts')}
                />
              ) : deploymentsPreviewQuery.data ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('rollouts')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
                >
                  No rollouts yet
                </button>
              ) : (
                <span className="font-mono text-[11px] text-muted-foreground">
                  —
                </span>
              )}
            </dd>
          </div>
        </dl>

        <nav
          role="tablist"
          aria-label="Configuration detail sections"
          className="flex flex-wrap items-center gap-1"
        >
          {(
            [
              { id: 'graph', label: 'Pipeline Graph' },
              { id: 'yaml', label: 'Raw YAML' },
              {
                id: 'versions',
                label: `Version History (${config.latest_version})`,
              },
              {
                id: 'rollouts',
                label:
                  rolloutCountLabel !== null
                    ? `Rollout History (${rolloutCountLabel})`
                    : 'Rollout History',
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer border-b-2 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
        <div className="mx-auto max-w-[1440px] space-y-4">
          {isViewingHistorical ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber/40 bg-amber/10 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-amber">
                <History className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Viewing historical version{' '}
                  <strong className="font-mono">
                    {activeVersion !== null
                      ? `v${activeVersion}`
                      : trimmedRequestedRev?.slice(0, 8)}
                  </strong>{' '}
                  (latest is{' '}
                  <strong className="font-mono">
                    v{config.latest_version}
                  </strong>
                  ).
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    router.push(FLEET_ROUTES.configurationDetail(configId))
                  }
                  className="inline-flex h-7 cursor-pointer items-center rounded border border-amber/40 bg-background px-2.5 font-medium text-foreground hover:bg-surface-2"
                >
                  Back to latest v{config.latest_version}
                </button>
                <button
                  type="button"
                  onClick={() => openCompareFor(activeRevision.revision_id)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-background px-2.5 font-medium text-foreground hover:bg-surface-2"
                >
                  <GitCompareArrows className="size-3" aria-hidden="true" />
                  <span>Compare with latest</span>
                </button>
                {canExecuteRollout ? (
                  <button
                    type="button"
                    onClick={() =>
                      setDeployRevisionId(activeRevision.revision_id)
                    }
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded bg-primary px-2.5 font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <Rocket className="size-3" aria-hidden="true" />
                    <span>
                      Deploy{' '}
                      {activeVersion !== null ? `v${activeVersion}` : 'version'}
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {isViewingHistorical && historicalRevQuery.isError ? (
            <div className="rounded-lg border border-border bg-surface-1">
              <FleetErrorState
                error={historicalRevQuery.error}
                fallbackMessage="Unable to load the requested historical revision."
                onRetry={() => void historicalRevQuery.refetch()}
                isRetrying={historicalRevQuery.isFetching}
              />
            </div>
          ) : isViewingHistorical && historicalRevQuery.isLoading ? (
            <FleetTableSkeleton rows={5} />
          ) : activeTab === 'graph' ? (
            <ConfigPipelineGraphTab
              key={activeRevision.revision_id}
              rawYaml={activeRevision.raw_yaml}
              requiredComponents={activeRevision.required_components}
              referencedEnvVars={activeRevision.referenced_env_vars ?? []}
            />
          ) : activeTab === 'yaml' ? (
            <ConfigRawYamlTab
              configName={config.name}
              version={activeVersion}
              sha256={activeRevision.sha256}
              changeNote={activeChangeNote}
              createdBy={activeRevision.created_by ?? config.created_by}
              createdAt={activeRevision.created_at ?? config.created_at}
              rawYaml={activeRevision.raw_yaml}
            />
          ) : activeTab === 'versions' ? (
            <ConfigVersionHistoryTab
              configId={config.config_id}
              latestVersion={config.latest_version}
              activeRevisionId={activeRevision.revision_id}
              canDeploy={canExecuteRollout}
              onViewRevision={handleSelectVersion}
              onCompareRevision={openCompareFor}
              onDeployRevision={(revId) => setDeployRevisionId(revId)}
            />
          ) : (
            <ConfigRolloutHistoryTab configId={config.config_id} />
          )}
        </div>
      </div>

      {editMetaOpen ? (
        <ConfigEditMetadataModal
          config={config}
          onClose={() => setEditMetaOpen(false)}
        />
      ) : null}

      {compareState ? (
        <ConfigVersionCompareModal
          configId={config.config_id}
          configName={config.name}
          initialBaseId={compareState.baseId}
          initialTargetId={compareState.targetId}
          onClose={() => setCompareState(null)}
        />
      ) : null}

      {compatOpen ? (
        <RevisionCompatibilityModal
          revision={{
            revision_id: activeRevision.revision_id,
            required_components: activeRevision.required_components,
          }}
          platformFilter={config.platform}
          onClose={() => setCompatOpen(false)}
        />
      ) : null}

      {deployRevisionId ? (
        <NewDeploymentWizardModal
          initialStep={2}
          initialRevisionId={deployRevisionId}
          platformFilter={config.platform}
          onClose={() => setDeployRevisionId(null)}
          onCreated={(summary) => {
            setDeployRevisionId(null);
            setSelectedDeploymentId(summary.deployment_id);
            router.push(FLEET_ROUTES.deployments);
          }}
        />
      ) : null}
    </div>
  );
}
