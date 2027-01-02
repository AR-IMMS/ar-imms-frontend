import { parseDocument } from 'yaml';

export interface FleetYamlMetadataHeader {
  mode: 'export' | 'clone';
  revisionId: string;
  sha256?: string;
  source?: string;
  status?: string;
  description?: string | null;
  timestamp?: string;
}

const HEADER_MARKERS = [
  'AR-IMMS Fleet Configuration Export',
  'Cloned from AR-IMMS Revision:',
] as const;

function buildHeaderLines(header: FleetYamlMetadataHeader): string[] {
  const ts = header.timestamp ?? new Date().toISOString();
  if (header.mode === 'clone') {
    const lines = [` Cloned from AR-IMMS Revision: ${header.revisionId}`];
    const detailParts = [
      header.sha256 ? `Base SHA-256: ${header.sha256.slice(0, 12)}` : null,
      header.source ? `Original Source: ${header.source}` : null,
    ].filter(Boolean);
    if (detailParts.length > 0) {
      lines.push(` ${detailParts.join(' | ')}`);
    }
    lines.push(` Cloned At:    ${ts}`);
    lines.push(' Note: Keep secrets referenced via ${env:VAR_NAME}.');
    return lines;
  }

  const lines = [
    ' AR-IMMS Fleet Configuration Export',
    ` Revision:    ${header.revisionId}`,
  ];
  if (header.sha256) {
    lines.push(` SHA-256:     ${header.sha256}`);
  }
  const sourceStatus = [
    header.source ? `Source: ${header.source}` : null,
    header.status ? `Status: ${header.status}` : null,
  ].filter(Boolean);
  if (sourceStatus.length > 0) {
    lines.push(` ${sourceStatus.join(' | ')}`);
  }
  if (header.description) {
    lines.push(` Description: ${header.description}`);
  }
  lines.push(` Exported At: ${ts}`);
  return lines;
}

function stripPreviousArImmsHeader(commentBefore: string | null): string {
  if (!commentBefore) {
    return '';
  }
  const blocks = commentBefore.split(/\n\s*\n/);
  const kept = blocks.filter(
    (block) => !HEADER_MARKERS.some((marker) => block.includes(marker))
  );
  return kept.join('\n\n').trim();
}

/**
 * Injects an AR-IMMS metadata header comment via `doc.commentBefore` without
 * duplicating prior AR-IMMS headers on repeated clones or exports.
 */
export function injectYamlHeaderComment(
  rawYaml: string,
  header: FleetYamlMetadataHeader
): string {
  const normalized = rawYaml.replace(/\r\n/g, '\n');
  const headerLines = buildHeaderLines(header);
  const headerBlock = headerLines.join('\n');
  const doc = parseDocument(normalized);

  if (doc.errors.length > 0 || !doc.contents) {
    const rawHeader = headerLines.map((line) => `#${line}`).join('\n');
    return `${rawHeader}\n${normalized}`;
  }

  const existing = stripPreviousArImmsHeader(doc.commentBefore);
  doc.commentBefore = existing ? `${headerBlock}\n\n${existing}` : headerBlock;
  return doc.toString();
}
