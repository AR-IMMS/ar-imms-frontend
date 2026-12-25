'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  FLEET_YAML_EDITOR_PLACEHOLDER,
  FLEET_YAML_LINE_HEIGHT_PX,
} from '../../lib/fleet-composer-constants';
import {
  tokenizeYamlLine,
  type YamlTokenType,
} from '../../lib/fleet-yaml-highlighter';

interface RawYamlEditorFieldProps {
  value: string;
  onChange: (_next: string) => void;
  warningLines: readonly number[];
  errorLines?: readonly number[];
  jumpTarget: { line: number; nonce: number } | null;
  selectionTarget?: { offset: number; nonce: number } | null;
  onCursorChange?: (_offset: number) => void;
  heightClass?: string;
  disabled?: boolean;
}

const LINE_STYLE = {
  height: FLEET_YAML_LINE_HEIGHT_PX,
  lineHeight: `${FLEET_YAML_LINE_HEIGHT_PX}px`,
};

/**
 * Tokyo Night token palette tuned for an overlay editor: no horizontal padding,
 * border, bold, or italic inside spans so monospace glyph widths match the caret 1:1.
 */
const EDITOR_TOKEN_CLASS: Record<YamlTokenType, string> = {
  comment: 'text-[#565f89] light:text-muted-foreground',
  key: 'text-[#7aa2f7] light:text-sky-700',
  env: 'rounded-[2px] bg-[#e0af68]/15 text-[#e0af68] light:bg-amber/15 light:text-amber-700',
  string: 'text-[#9ece6a] light:text-emerald-700',
  number: 'text-[#ff9e64] light:text-orange-600',
  boolean: 'text-[#bb9af7] light:text-violet-700',
  punctuation: 'text-[#89ddff] light:text-muted-foreground',
  plain: 'text-[#c0caf5] light:text-foreground',
};

function offsetToLineNumber(text: string, offset: number): number {
  let line = 1;
  const clamped = Math.max(0, Math.min(offset, text.length));
  for (let i = 0; i < clamped; i += 1) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
    }
  }
  return line;
}

export function RawYamlEditorField({
  value,
  onChange,
  warningLines,
  errorLines = [],
  jumpTarget,
  selectionTarget,
  onCursorChange,
  heightClass = 'h-72 lg:h-96',
  disabled,
}: RawYamlEditorFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const codeOverlayRef = useRef<HTMLPreElement>(null);
  const [activeLine, setActiveLine] = useState<number | null>(null);

  const lines = useMemo(() => value.split('\n'), [value]);
  const tokenizedLines = useMemo(() => lines.map(tokenizeYamlLine), [lines]);
  const lineCount = Math.max(1, lines.length);
  const warningSet = useMemo(() => new Set(warningLines), [warningLines]);
  const errorSet = useMemo(() => new Set(errorLines), [errorLines]);

  function syncScroll(scrollTop: number, scrollLeft: number) {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
    if (backdropRef.current) {
      backdropRef.current.scrollTop = scrollTop;
    }
    if (codeOverlayRef.current) {
      codeOverlayRef.current.scrollTop = scrollTop;
      codeOverlayRef.current.scrollLeft = scrollLeft;
    }
  }

  useEffect(() => {
    if (!jumpTarget || !textareaRef.current) {
      return;
    }
    const textarea = textareaRef.current;
    const targetLines = textarea.value.split('\n');
    const clampedLine = Math.max(
      1,
      Math.min(jumpTarget.line, targetLines.length)
    );
    const offset = targetLines
      .slice(0, clampedLine - 1)
      .reduce((total, line) => total + line.length + 1, 0);
    textarea.focus();
    textarea.setSelectionRange(
      offset,
      offset + (targetLines[clampedLine - 1]?.length ?? 0)
    );
    const nextTop = Math.max(0, (clampedLine - 3) * FLEET_YAML_LINE_HEIGHT_PX);
    textarea.scrollTop = nextTop;
    syncScroll(nextTop, textarea.scrollLeft);
  }, [jumpTarget]);

  useEffect(() => {
    if (!selectionTarget || !textareaRef.current) {
      return;
    }
    const textarea = textareaRef.current;
    const clampedOffset = Math.max(
      0,
      Math.min(selectionTarget.offset, textarea.value.length)
    );
    textarea.focus();
    textarea.setSelectionRange(clampedOffset, clampedOffset);
    setActiveLine(offsetToLineNumber(textarea.value, clampedOffset));
  }, [selectionTarget]);

  function handleCursorUpdate(offset: number, text: string = value) {
    setActiveLine(offsetToLineNumber(text, offset));
    onCursorChange?.(offset);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Tab' || event.shiftKey || disabled) {
      return;
    }
    event.preventDefault();
    const textarea = event.currentTarget;
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? start;
    const next = `${value.slice(0, start)}  ${value.slice(end)}`;
    onChange(next);
    const nextOffset = start + 2;
    handleCursorUpdate(nextOffset, next);
    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.setSelectionRange(nextOffset, nextOffset);
      }
    });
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
          const isActive = activeLine === lineNumber;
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
                      : isActive
                        ? 'bg-[#24283b]/70 font-medium text-[#c0caf5] light:bg-surface-2 light:text-foreground'
                        : 'text-[#565f89] light:text-muted-foreground'
              }
            >
              {lineNumber}
            </div>
          );
        })}
        <div style={LINE_STYLE} />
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
            const isActive = activeLine === lineNumber;
            const rowClass = isJumpTarget
              ? 'bg-[#7aa2f7]/15 light:bg-primary/15'
              : isError
                ? 'bg-[#f7768e]/15 light:bg-critical/15'
                : isWarning
                  ? 'bg-[#e0af68]/10 light:bg-amber/10'
                  : isActive
                    ? 'bg-[#24283b]/45 light:bg-surface-2/60'
                    : '';
            return (
              <div key={lineNumber} style={LINE_STYLE} className={rowClass} />
            );
          })}
          <div style={LINE_STYLE} />
        </div>

        <pre
          ref={codeOverlayRef}
          aria-hidden="true"
          style={{
            lineHeight: `${FLEET_YAML_LINE_HEIGHT_PX}px`,
            tabSize: 2,
          }}
          className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre px-3.5 py-2 font-mono text-xs"
        >
          {tokenizedLines.map((tokens, lineIndex) => (
            <div key={lineIndex} style={LINE_STYLE}>
              {tokens.length > 0
                ? tokens.map((token, tokenIndex) => (
                    <span
                      key={tokenIndex}
                      className={EDITOR_TOKEN_CLASS[token.type]}
                    >
                      {token.text}
                    </span>
                  ))
                : '\u200b'}
            </div>
          ))}
          <div style={LINE_STYLE} />
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          disabled={disabled}
          spellCheck={false}
          wrap="off"
          aria-label="Raw OpenTelemetry Collector YAML"
          placeholder={FLEET_YAML_EDITOR_PLACEHOLDER}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next);
            handleCursorUpdate(event.target.selectionStart ?? 0, next);
          }}
          onClick={(event) =>
            handleCursorUpdate(event.currentTarget.selectionStart ?? 0)
          }
          onKeyDown={handleKeyDown}
          onKeyUp={(event) =>
            handleCursorUpdate(event.currentTarget.selectionStart ?? 0)
          }
          onSelect={(event) =>
            handleCursorUpdate(event.currentTarget.selectionStart ?? 0)
          }
          onBlur={() => setActiveLine(null)}
          onScroll={(event) =>
            syncScroll(
              event.currentTarget.scrollTop,
              event.currentTarget.scrollLeft
            )
          }
          style={{
            lineHeight: `${FLEET_YAML_LINE_HEIGHT_PX}px`,
            tabSize: 2,
          }}
          className={`custom-scrollbar relative z-10 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent px-3.5 py-2 font-mono text-xs caret-[#c0caf5] selection:bg-[#33467c]/75 placeholder:text-[#565f89] focus:outline-none light:caret-foreground light:selection:bg-primary/25 light:placeholder:text-muted-foreground ${
            value.length > 0
              ? 'text-transparent'
              : 'text-[#c0caf5] light:text-foreground'
          }`}
        />
      </div>
    </div>
  );
}
