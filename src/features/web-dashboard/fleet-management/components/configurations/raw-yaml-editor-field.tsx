'use client';

import { useEffect, useRef } from 'react';
import {
  FLEET_YAML_EDITOR_PLACEHOLDER,
  FLEET_YAML_LINE_HEIGHT_PX,
} from '../../lib/fleet-composer-constants';

interface RawYamlEditorFieldProps {
  value: string;
  onChange: (_next: string) => void;
  warningLines: readonly number[];
  errorLines?: readonly number[];
  jumpTarget: { line: number; nonce: number } | null;
  onCursorChange?: (_offset: number) => void;
  heightClass?: string;
  disabled?: boolean;
}

const LINE_STYLE = {
  height: FLEET_YAML_LINE_HEIGHT_PX,
  lineHeight: `${FLEET_YAML_LINE_HEIGHT_PX}px`,
};

export function RawYamlEditorField({
  value,
  onChange,
  warningLines,
  errorLines = [],
  jumpTarget,
  onCursorChange,
  heightClass = 'h-72 lg:h-96',
  disabled,
}: RawYamlEditorFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(1, value.split('\n').length);
  const warningSet = new Set(warningLines);
  const errorSet = new Set(errorLines);

  useEffect(() => {
    if (!jumpTarget || !textareaRef.current) {
      return;
    }
    const textarea = textareaRef.current;
    const lines = textarea.value.split('\n');
    const offset = lines
      .slice(0, jumpTarget.line - 1)
      .reduce((total, line) => total + line.length + 1, 0);
    textarea.focus();
    textarea.setSelectionRange(
      offset,
      offset + (lines[jumpTarget.line - 1]?.length ?? 0)
    );
    const nextTop = Math.max(
      0,
      (jumpTarget.line - 3) * FLEET_YAML_LINE_HEIGHT_PX
    );
    textarea.scrollTop = nextTop;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = nextTop;
    }
    if (backdropRef.current) {
      backdropRef.current.scrollTop = nextTop;
    }
  }, [jumpTarget]);

  function handleSyncScroll(scrollTop: number) {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
    if (backdropRef.current) {
      backdropRef.current.scrollTop = scrollTop;
    }
  }

  return (
    <div
      className={`flex overflow-hidden rounded-lg border border-[#292e42] bg-[#1a1b26] focus-within:ring-2 focus-within:ring-ring light:border-input light:bg-background ${heightClass}`}
    >
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 select-none overflow-hidden border-r border-[#292e42] bg-[#16161e] py-2 pr-2.5 text-right font-mono text-xs tabular-nums light:border-border light:bg-surface-2/60"
      >
        {Array.from({ length: lineCount }, (_, index) => {
          const lineNumber = index + 1;
          const isJumpTarget = jumpTarget?.line === lineNumber;
          const isError = errorSet.has(lineNumber);
          const isWarning = warningSet.has(lineNumber);
          return (
            <div
              key={lineNumber}
              style={LINE_STYLE}
              className={
                isJumpTarget
                  ? 'bg-[#7aa2f7]/20 font-semibold text-[#7aa2f7] light:bg-primary/20 light:text-primary'
                  : isError
                    ? 'bg-[#f7768e]/20 font-semibold text-[#f7768e] light:bg-critical/15 light:text-critical'
                    : isWarning
                      ? 'bg-[#e0af68]/15 font-semibold text-[#e0af68] light:bg-amber/15 light:text-amber'
                      : 'text-[#565f89] light:text-muted-foreground'
              }
            >
              {lineNumber}
            </div>
          );
        })}
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div
          ref={backdropRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden py-2"
        >
          {Array.from({ length: lineCount }, (_, index) => {
            const lineNumber = index + 1;
            const isJumpTarget = jumpTarget?.line === lineNumber;
            const isError = errorSet.has(lineNumber);
            const isWarning = warningSet.has(lineNumber);
            const rowClass = isJumpTarget
              ? 'bg-[#7aa2f7]/15 light:bg-primary/15'
              : isError
                ? 'bg-[#f7768e]/15 light:bg-critical/15'
                : isWarning
                  ? 'bg-[#e0af68]/10 light:bg-amber/10'
                  : '';
            return (
              <div key={lineNumber} style={LINE_STYLE} className={rowClass} />
            );
          })}
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          disabled={disabled}
          spellCheck={false}
          wrap="off"
          aria-label="Raw OpenTelemetry Collector YAML"
          placeholder={FLEET_YAML_EDITOR_PLACEHOLDER}
          onChange={(event) => {
            onChange(event.target.value);
            onCursorChange?.(event.target.selectionStart ?? 0);
          }}
          onClick={(event) =>
            onCursorChange?.(event.currentTarget.selectionStart ?? 0)
          }
          onKeyUp={(event) =>
            onCursorChange?.(event.currentTarget.selectionStart ?? 0)
          }
          onSelect={(event) =>
            onCursorChange?.(event.currentTarget.selectionStart ?? 0)
          }
          onScroll={(event) => handleSyncScroll(event.currentTarget.scrollTop)}
          style={{ lineHeight: `${FLEET_YAML_LINE_HEIGHT_PX}px` }}
          className="custom-scrollbar relative z-10 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent px-3.5 py-2 font-mono text-xs text-[#c0caf5] placeholder:text-[#565f89] focus:outline-none light:text-foreground light:placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}
