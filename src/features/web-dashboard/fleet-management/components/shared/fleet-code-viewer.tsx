'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  tokenizeYamlLine,
  type YamlTokenType,
} from '../../lib/fleet-yaml-highlighter';

const YAML_TOKEN_CLASS: Record<YamlTokenType, string> = {
  comment: 'italic text-[#565f89] light:text-muted-foreground',
  key: 'text-[#7aa2f7] light:text-sky-700',
  env: 'rounded bg-[#e0af68]/15 px-0.5 font-semibold text-[#e0af68] ring-1 ring-[#e0af68]/30 light:bg-amber/15 light:text-amber-700 light:ring-amber/30',
  string: 'text-[#9ece6a] light:text-emerald-700',
  number: 'text-[#ff9e64] light:text-orange-600',
  boolean: 'text-[#bb9af7] light:text-violet-700',
  punctuation: 'text-[#89ddff] light:text-muted-foreground',
  plain: 'text-[#c0caf5] light:text-foreground',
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
          ? 'overflow-hidden bg-[#1a1b26] light:bg-background'
          : 'overflow-hidden rounded-lg border border-[#292e42] bg-[#1a1b26] light:border-border light:bg-surface-1'
      }${fullHeight ? ' flex min-h-0 flex-1 flex-col' : ''}`}
    >
      {(title || content || extraActions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292e42] bg-[#16161e] px-3 py-2 light:border-border light:bg-surface-2/80">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-mono text-xs font-semibold text-[#c0caf5] light:text-foreground">
              {title ?? 'Source'}
            </span>
            {language === 'yaml' ? (
              <span className="shrink-0 rounded bg-[#7aa2f7]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#7aa2f7] light:bg-primary/15 light:text-primary">
                YAML
              </span>
            ) : null}
            {lineCountLabel ? (
              <span className="shrink-0 font-mono text-xs tabular-nums text-[#565f89] light:text-muted-foreground">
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
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-[#292e42] bg-[#1a1b26] px-2 text-xs font-medium text-[#a9b1d6] transition-colors hover:border-[#7aa2f7]/60 hover:text-[#c0caf5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring light:border-border light:bg-surface-1 light:text-muted-foreground light:hover:border-primary/50 light:hover:text-foreground"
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
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-[#292e42] bg-[#1a1b26] px-2 text-xs font-medium text-[#a9b1d6] transition-colors hover:border-[#7aa2f7]/60 hover:text-[#c0caf5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring light:border-border light:bg-surface-1 light:text-muted-foreground light:hover:border-primary/50 light:hover:text-foreground"
              >
                {copied ? (
                  <>
                    <Check
                      className="size-3.5 text-[#9ece6a] light:text-neon-green"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span className="text-[#9ece6a] light:text-neon-green">
                      Copied
                    </span>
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
        <div className="p-4 font-mono text-xs text-[#565f89] light:text-muted-foreground">
          {emptyLabel}
        </div>
      ) : (
        <div
          className={`custom-scrollbar overflow-auto bg-[#1a1b26] font-mono text-xs light:bg-background ${
            fullHeight ? 'min-h-0 flex-1' : maxHeightClass
          }`}
        >
          <div className="flex min-h-full min-w-max flex-col">
            <div className="flex min-w-max">
              <div
                aria-hidden="true"
                className="h-2 w-12 shrink-0 sticky left-0 z-10 border-r border-[#292e42] bg-[#16161e] light:border-border light:bg-surface-2/40"
              />
              <div className="h-2 flex-1" />
            </div>
            {lines.map((line, index) => {
              const lineNumber = index + 1;
              const isHighlighted = highlightedLine === lineNumber;

              return (
                <div
                  key={lineNumber}
                  ref={isHighlighted ? highlightedRowRef : undefined}
                  className={`group flex leading-5 transition-colors ${
                    isHighlighted
                      ? 'bg-[#f7768e]/15 text-[#c0caf5] light:bg-critical/15 light:text-foreground'
                      : 'hover:bg-[#292e42]/45 light:hover:bg-surface-2/50'
                  }`}
                >
                  <span
                    className={`sticky left-0 z-10 w-12 shrink-0 select-none border-r border-[#292e42] px-3 py-0.5 text-right tabular-nums transition-colors light:border-border ${
                      isHighlighted
                        ? 'bg-[#2a1f2d] font-semibold text-[#f7768e] light:bg-critical/15 light:text-critical'
                        : 'bg-[#16161e] text-[#565f89] group-hover:bg-[#1f2335] group-hover:text-[#7aa2f7] light:bg-surface-2/40 light:text-muted-foreground light:group-hover:bg-surface-2 light:group-hover:text-foreground'
                    }`}
                  >
                    {lineNumber}
                  </span>
                  <pre className="min-w-0 flex-1 whitespace-pre px-3.5 py-0.5 text-[#c0caf5] light:text-foreground">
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
            <div className="flex min-h-2 flex-1">
              <div
                aria-hidden="true"
                className="sticky left-0 z-10 w-12 shrink-0 border-r border-[#292e42] bg-[#16161e] light:border-border light:bg-surface-2/40"
              />
              <div className="flex-1" />
            </div>
          </div>
        </div>
      )}

      {!embedded && lines.length > 0 ? (
        <div className="flex h-6 shrink-0 items-center justify-between border-t border-[#292e42] bg-[#16161e] px-3 font-mono text-[10px] text-[#565f89] light:border-border light:bg-surface-2/80 light:text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#7aa2f7]/15 px-1.5 py-0.5 font-semibold tracking-wide text-[#7aa2f7] light:bg-primary/15 light:text-primary">
              RO
            </span>
            <span>{language === 'yaml' ? 'yaml' : 'text'}</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>utf-8</span>
            <span>{lines.length}L</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
