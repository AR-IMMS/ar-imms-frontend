import type {
  FleetComposerSignal,
  FleetPlatform,
  FleetStarterTemplate,
  FleetTemplateStack,
} from '@/types/fleet-config';
import type { FleetAgentOs } from '@/types/fleet-inventory';

export const FLEET_STACK_MAX_SELECTION = 10;

export type StackTargetOsFilter = 'all' | FleetAgentOs;

const STACK_ORDER: readonly FleetTemplateStack[] = [
  'host',
  'redis',
  'postgresql',
  'mongodb',
  'docker',
  'application',
];

export const STACK_GROUP_LABEL: Record<string, string> = {
  host: 'Host',
  redis: 'Redis',
  postgresql: 'PostgreSQL',
  mongodb: 'MongoDB',
  docker: 'Docker',
  application: 'Application',
};

export function matchesPlatformFilter(
  platforms: readonly FleetPlatform[] | undefined,
  filter: StackTargetOsFilter
): boolean {
  if (filter === 'all' || !platforms || platforms.length === 0) {
    return true;
  }
  return platforms.includes(filter);
}

export function groupTemplatesByStack(
  templates: readonly FleetStarterTemplate[]
): Array<{ stack: string; label: string; items: FleetStarterTemplate[] }> {
  const buckets = new Map<string, FleetStarterTemplate[]>();
  for (const tpl of templates) {
    const key = tpl.stack ?? 'application';
    const existing = buckets.get(key);
    if (existing) {
      existing.push(tpl);
    } else {
      buckets.set(key, [tpl]);
    }
  }

  const orderedKeys = [
    ...STACK_ORDER.filter((key) => buckets.has(key)),
    ...Array.from(buckets.keys())
      .filter((key) => !STACK_ORDER.includes(key as FleetTemplateStack))
      .sort(),
  ];

  return orderedKeys.map((stack) => ({
    stack,
    label: STACK_GROUP_LABEL[stack] ?? stack,
    items: buckets.get(stack) ?? [],
  }));
}

export function getTemplateSignals(
  template: Pick<FleetStarterTemplate, 'signal' | 'required_components'>
): FleetComposerSignal[] {
  if (template.signal) {
    return [template.signal];
  }
  return ['metrics'];
}

export function extractTemplateBundleConflictInfo(message: string): {
  reason: string;
  guidance: string;
} {
  return {
    reason:
      message || 'Selected templates have conflicting component configuration.',
    guidance:
      'Review overlapping receivers or parameter keys across the selected templates and retry, or instantiate one template at a time.',
  };
}
