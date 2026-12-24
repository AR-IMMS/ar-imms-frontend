'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  tokenizeYamlLine,
  type YamlTokenType,
} from '../../lib/fleet-yaml-highlighter';

const YAML_TOKEN_CLASS: Record<YamlTokenType, string> = {
  comment: 'italic text-muted-foreground',
  key: 'text-sky-400 light:text-sky-700',
  env: 'rounded bg-amber/15 px-0.5 font-semibold text-amber',
  string: 'text-emerald-400 light:text-emerald-700',
  number: 'text-violet-400 light:text-violet-700',
  boolean: 'text-amber',
  punctuation: 'text-muted-foreground',
  plain: 'text-foreground',
};

interface FleetCodeViewerProps {
  content: string;
  downloadContent?: string;
  title?: string;
  downloadFilename?: string;
  highlightedLine?: number | null;
  maxHeightClass?: string;
  emptyLabel?: string;
  embedded?: boolean;
  fullHeight?: boolean;
  language?: 'plain' | 'yaml';
  extraActions?: ReactNode;
}

export function FleetCodeViewer({
  content,
  downloadContent,
  title,
  downloadFilename,
  highlightedLine,
  maxHeightClass = 'max-h-96',
  emptyLabel = 'No content available.',
  embedded = false,
  fullHeight = false,
  language = 'plain',
  extraActions,
}: FleetCodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const highlightedRowRef = useRef<HTMLDivElement>(null);
  const lines = content ? content.split('\n') : [];

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (highlightedLine && highlightedRowRef.current) {
      highlightedRowRef.current.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      });
    }
  }, [highlightedLine]);

  async function handleCopy() {
    if (!content) {
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    const fileBody = downloadContent ?? content;
    if (!fileBody || !downloadFilename) {
      return;
    }
    const blob = new Blob([fileBody], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadFilename;
    link.click();
    URL.revokeObjectURL(url);
  }

  const lineCountLabel =
    lines.length > 0
      ? `${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`
      : null;

  return (
    <div
      className={`${
        embedded
          ? 'overflow-hidden bg-background'
          : 'overflow-hidden rounded-lg border border-border bg-surface-1'
      }${fullHeight ? ' flex min-h-0 flex-1 flex-col' : ''}`}
    >
      {(title || content || extraActions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/80 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-mono text-xs font-semibold text-foreground">
              {title ?? 'Source'}
            </span>
            {lineCountLabel ? (
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {lineCountLabel}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {extraActions}
            {downloadFilename && content ? (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Download
                  className="size-3.5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Download</span>
              </button>
            ) : null}
            {content ? (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-surface-1 px-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <>
                    <Check
                      className="size-3.5 text-neon-green"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span className="text-neon-green">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="size-3.5"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Copy</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>
      )}

      {lines.length === 0 ? (
        <div className="p-4 font-mono text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      ) : (
        <div
          className={`custom-scrollbar overflow-auto bg-background py-2 font-mono text-xs ${
            fullHeight ? 'min-h-0 flex-1' : maxHeightClass
          }`}
        >
          {lines.map((line, index) => {
            const lineNumber = index + 1;
            const isHighlighted = highlightedLine === lineNumber;

            return (
              <div
                key={lineNumber}
                ref={isHighlighted ? highlightedRowRef : undefined}
                className={`flex px-3 py-0.5 leading-5 ${
                  isHighlighted ? 'bg-critical/15 text-foreground' : ''
                }`}
              >
                <span className="w-10 shrink-0 select-none pr-3 text-right tabular-nums text-muted-foreground">
                  {lineNumber}
                </span>
                <pre className="whitespace-pre text-foreground">
                  {language === 'yaml' && line
                    ? tokenizeYamlLine(line).map((token, tokenIdx) => (
                        <span
                          key={tokenIdx}
                          className={YAML_TOKEN_CLASS[token.type]}
                        >
                          {token.text}
                        </span>
                      ))
                    : line || ' '}
                </pre>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
