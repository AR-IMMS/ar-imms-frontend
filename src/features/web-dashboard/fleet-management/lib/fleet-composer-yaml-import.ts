import type { FleetComposerGraph } from '@/types/fleet-config';
import {
  describePreservedRawBlocks,
  hasPreservedRawBlocks,
  parseYamlForComposerSync,
  type FleetPreservedRawBlocks,
} from './fleet-composer-yaml-sync';

export interface FleetYamlToComposerResult {
  graph: FleetComposerGraph;
  preservedRawBlocks: FleetPreservedRawBlocks;
  omittedWarnings: string[];
}

export type FleetYamlImportOutcome =
  { ok: true; data: FleetYamlToComposerResult } | { ok: false; error: string };

/**
 * Parses an OTel Collector YAML string into a Visual Composer graph while preserving
 * `extensions`, `connectors`, and custom `service` sections for hybrid save/validate.
 */
export function parseRawYamlToComposerGraph(
  rawYaml: string
): FleetYamlImportOutcome {
  const synced = parseYamlForComposerSync(rawYaml);
  if (!synced.ok) {
    return {
      ok: false,
      error:
        'Unable to parse YAML into a Visual Composer graph. Use Clone to YAML instead.',
    };
  }

  const { graph, preservedRawBlocks } = synced.data;
  if (
    graph.receivers.length === 0 &&
    graph.exporters.length === 0 &&
    graph.pipelines.length === 0 &&
    !hasPreservedRawBlocks(preservedRawBlocks)
  ) {
    return {
      ok: false,
      error:
        'No Visual Composer components or pipelines were found in this YAML. Use Clone to YAML instead.',
    };
  }

  return {
    ok: true,
    data: {
      graph,
      preservedRawBlocks,
      omittedWarnings: describePreservedRawBlocks(preservedRawBlocks),
    },
  };
}
