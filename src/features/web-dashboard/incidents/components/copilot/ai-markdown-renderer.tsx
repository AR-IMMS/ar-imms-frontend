'use client';

import {
  isValidElement,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { extractCodeLanguage, sanitizeLinkHref } from './ai-markdown-utils';
import { AiMermaidDiagram } from './ai-mermaid-diagram';

interface CodeElementProps {
  className?: string;
  children?: ReactNode;
}

function extractNodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join('');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return '';
}

function FencedCodeBlock({
  language,
  code,
}: {
  language: string | null;
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      // Clipboard API may be unavailable
    }
  }, [code]);

  return (
    <div className="my-2 overflow-hidden rounded-md border border-border bg-surface-2/60">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 px-2.5 py-1">
        <span className="font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {language ?? 'code'}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={copied ? 'Copied code block' : 'Copy code block'}
          className="inline-flex h-5 cursor-pointer items-center gap-1 rounded border border-border bg-background/60 px-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? (
            <Check className="size-3 text-neon-green" aria-hidden="true" />
          ) : (
            <Copy className="size-3" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="custom-scrollbar max-h-72 overflow-x-auto bg-background/80 p-2.5 font-mono text-[11px] leading-relaxed text-foreground/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface AiMarkdownRendererProps {
  text: string;
  streaming: boolean;
}

export const AiMarkdownRenderer = memo(function AiMarkdownRenderer({
  text,
  streaming,
}: AiMarkdownRendererProps) {
  const components: Components = {
    h1: ({ children }) => (
      <h1 className="pt-2 text-sm font-semibold tracking-tight text-foreground first:pt-0">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="pt-2 text-[13px] font-semibold tracking-tight text-foreground first:pt-0">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="pt-1.5 text-xs font-semibold text-foreground first:pt-0">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="pt-1 text-xs font-medium text-foreground first:pt-0">
        {children}
      </h4>
    ),
    p: ({ children }) => (
      <p className="text-xs leading-relaxed text-foreground/90">{children}</p>
    ),
    strong: ({ children }) => (
      <strong className="font-semibold text-foreground">{children}</strong>
    ),
    em: ({ children }) => <em className="italic">{children}</em>,
    del: ({ children }) => (
      <del className="text-muted-foreground line-through">{children}</del>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-1.5 border-l-2 border-primary/50 bg-surface-2/40 py-1 pl-2.5 pr-2 text-xs text-muted-foreground">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-2 border-border" />,
    ul: ({ children }) => (
      <ul className="my-1 list-disc space-y-1 pl-4 text-xs text-foreground/90 marker:text-muted-foreground">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-1 list-decimal space-y-1 pl-4 text-xs text-foreground/90 marker:font-mono marker:text-[11px] marker:text-muted-foreground">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    a: ({ href, children }) => {
      const safeHref = sanitizeLinkHref(href);
      if (!safeHref) {
        return <span className="text-muted-foreground">{children}</span>;
      }
      const isExternal =
        safeHref.startsWith('http://') || safeHref.startsWith('https://');
      return (
        <a
          href={safeHref}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="inline text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
          {isExternal ? (
            <ArrowUpRight
              className="ml-0.5 inline size-3 align-baseline"
              aria-hidden="true"
            />
          ) : null}
        </a>
      );
    },
    table: ({ children }) => (
      <div className="custom-scrollbar my-2 overflow-x-auto rounded-md border border-border">
        <table className="w-full border-collapse text-left text-[11px]">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-surface-2 text-foreground">{children}</thead>
    ),
    tbody: ({ children }) => (
      <tbody className="divide-y divide-border/70 bg-background/40">
        {children}
      </tbody>
    ),
    tr: ({ children }) => (
      <tr className="transition-colors hover:bg-surface-2/40">{children}</tr>
    ),
    th: ({ children }) => (
      <th className="whitespace-nowrap border-b border-border px-2 py-1.5 font-semibold text-foreground">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-2 py-1.5 align-top text-foreground/90 [&_code]:whitespace-nowrap">
        {children}
      </td>
    ),
    pre: ({ children }) => {
      if (isValidElement<CodeElementProps>(children)) {
        const language = extractCodeLanguage(children.props.className);
        const rawCode = extractNodeText(children.props.children).replace(
          /\n$/,
          ''
        );
        if (language === 'mermaid') {
          return <AiMermaidDiagram code={rawCode} isStreaming={streaming} />;
        }
        return <FencedCodeBlock language={language} code={rawCode} />;
      }
      return (
        <pre className="custom-scrollbar my-2 overflow-x-auto rounded-md border border-border bg-background/80 p-2.5 font-mono text-[11px] text-foreground/90">
          {children}
        </pre>
      );
    },
    code: ({ className, children }) => (
      <code
        className={`rounded border border-border bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-primary ${className ?? ''}`}
      >
        {children}
      </code>
    ),
  };

  return (
    <div className="min-w-0 space-y-1.5 break-words text-xs leading-relaxed text-foreground">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
      {streaming ? (
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-1.5 align-middle bg-primary motion-safe:animate-pulse"
        />
      ) : null}
    </div>
  );
});
