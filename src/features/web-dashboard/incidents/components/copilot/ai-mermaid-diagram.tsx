'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { sanitizeSvgDocument } from './ai-markdown-utils';

type MermaidModule = (typeof import('mermaid'))['default'];
type DiagramPalette = 'colorful' | 'light' | 'blueprint';

const PALETTE_OPTIONS: readonly {
  key: DiagramPalette;
  label: string;
  isLightCanvas: boolean;
}[] = [
  { key: 'colorful', label: 'Vibrant', isLightCanvas: false },
  { key: 'light', label: 'Mermaid.live', isLightCanvas: true },
  { key: 'blueprint', label: 'Blueprint', isLightCanvas: false },
];

let mermaidPromise: Promise<MermaidModule> | null = null;
let renderQueue: Promise<void> = Promise.resolve();
let renderCounter = 0;

function loadMermaid(): Promise<MermaidModule> {
  mermaidPromise ??= import('mermaid').then((mod) => mod.default);
  return mermaidPromise;
}

function getMermaidConfig(palette: DiagramPalette) {
  const shared = {
    startOnLoad: false,
    securityLevel: 'strict' as const,
    suppressErrorRendering: true,
    fontFamily: 'var(--font-ibm-plex-sans), system-ui, sans-serif',
    flowchart: {
      curve: 'basis' as const,
      htmlLabels: true,
      nodeSpacing: 44,
      rankSpacing: 52,
      padding: 14,
    },
  };

  if (palette === 'light') {
    return {
      ...shared,
      theme: 'default' as const,
      themeVariables: {
        fontSize: '13px',
      },
    };
  }

  if (palette === 'blueprint') {
    return {
      ...shared,
      theme: 'base' as const,
      themeVariables: {
        darkMode: true,
        background: '#0d1117',
        primaryColor: '#1e2633',
        primaryTextColor: '#f0f6fc',
        primaryBorderColor: '#38bdf8',
        secondaryColor: '#151b23',
        secondaryTextColor: '#f0f6fc',
        secondaryBorderColor: '#2dd4bf',
        tertiaryColor: '#263142',
        tertiaryTextColor: '#f0f6fc',
        lineColor: '#60a5fa',
        textColor: '#f0f6fc',
        mainBkg: '#1e2633',
        nodeBorder: '#38bdf8',
        clusterBkg: '#151b23',
        clusterBorder: '#2a3444',
        edgeLabelBackground: '#151b23',
        noteBkgColor: '#1e2633',
        noteTextColor: '#f0f6fc',
        noteBorderColor: '#fbbf24',
        fontSize: '13px',
      },
    };
  }

  // Default: vibrant mermaid.live-inspired jewel-tone palette for dark UI.
  return {
    ...shared,
    theme: 'base' as const,
    themeVariables: {
      darkMode: true,
      background: '#0f172a',
      primaryColor: '#312e81',
      primaryTextColor: '#eef2ff',
      primaryBorderColor: '#818cf8',
      secondaryColor: '#134e4a',
      secondaryTextColor: '#ccfbf1',
      secondaryBorderColor: '#2dd4bf',
      tertiaryColor: '#451a03',
      tertiaryTextColor: '#fef3c7',
      tertiaryBorderColor: '#fbbf24',
      lineColor: '#38bdf8',
      textColor: '#f1f5f9',
      mainBkg: '#312e81',
      nodeBorder: '#818cf8',
      nodeTextColor: '#eef2ff',
      clusterBkg: '#1e293b',
      clusterBorder: '#6366f1',
      edgeLabelBackground: '#1e293b',
      titleColor: '#f8fafc',
      actorBkg: '#312e81',
      actorBorder: '#818cf8',
      actorTextColor: '#eef2ff',
      noteBkgColor: '#422006',
      noteTextColor: '#fef3c7',
      noteBorderColor: '#f59e0b',
      cScale0: '#4f46e5',
      cScale1: '#0d9488',
      cScale2: '#d97706',
      cScale3: '#db2777',
      cScale4: '#2563eb',
      cScale5: '#7c3aed',
      cScale6: '#059669',
      cScale7: '#e11d48',
      fontSize: '13px',
    },
  };
}

function enqueueMermaidRender(
  idPrefix: string,
  code: string,
  palette: DiagramPalette
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    renderQueue = renderQueue
      .catch(() => {
        // Keep queue alive after a previous failed render
      })
      .then(async () => {
        try {
          const mermaid = await loadMermaid();
          mermaid.initialize(getMermaidConfig(palette));
          renderCounter += 1;
          const renderId = `${idPrefix}-${renderCounter}`;
          const { svg } = await mermaid.render(renderId, code);
          resolve(svg);
        } catch (err) {
          reject(err);
        }
      });
  });
}

function enhanceSvgNode(svgEl: SVGSVGElement, palette: DiagramPalette) {
  const nodeShapes = svgEl.querySelectorAll(
    '.node rect, .node polygon, .node circle, .node ellipse, .cluster rect'
  );
  nodeShapes.forEach((shape) => {
    if (shape.tagName.toLowerCase() === 'rect') {
      shape.setAttribute('rx', '8');
      shape.setAttribute('ry', '8');
    }
    shape.setAttribute('stroke-width', '1.75');
  });

  if (palette === 'colorful') {
    const colorfulStops: readonly { fill: string; stroke: string }[] = [
      { fill: '#312e81', stroke: '#818cf8' },
      { fill: '#134e4a', stroke: '#2dd4bf' },
      { fill: '#1e3a8a', stroke: '#38bdf8' },
      { fill: '#451a03', stroke: '#fbbf24' },
      { fill: '#4c1d95', stroke: '#c084fc' },
      { fill: '#500724', stroke: '#f472b6' },
    ];
    const nodes = svgEl.querySelectorAll('.node');
    nodes.forEach((node, idx) => {
      const stop = colorfulStops[idx % colorfulStops.length];
      node
        .querySelectorAll('rect, polygon, circle, ellipse, path')
        .forEach((shape) => {
          const el = shape as SVGElement;
          el.style.fill = stop.fill;
          el.style.stroke = stop.stroke;
          el.style.filter = 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.28))';
        });
    });
  } else if (palette === 'light') {
    svgEl.querySelectorAll('.node rect, .node polygon').forEach((shape) => {
      const el = shape as SVGElement;
      el.style.filter = 'drop-shadow(0 1px 3px rgba(15, 23, 42, 0.08))';
    });
  }
}

function injectSanitizedSvg(
  container: HTMLDivElement | null,
  svgMarkup: string,
  responsiveInline: boolean,
  palette: DiagramPalette
) {
  if (!container) {
    return;
  }
  const svgEl = sanitizeSvgDocument(svgMarkup);
  if (!svgEl) {
    container.replaceChildren();
    return;
  }
  enhanceSvgNode(svgEl, palette);
  if (responsiveInline) {
    svgEl.style.maxWidth = '100%';
    svgEl.style.height = 'auto';
    svgEl.style.display = 'block';
    svgEl.style.margin = '0 auto';
  } else {
    svgEl.style.maxWidth = 'none';
    svgEl.style.height = 'auto';
    svgEl.style.display = 'block';
  }
  container.replaceChildren(document.importNode(svgEl, true));
}

interface AiMermaidDiagramProps {
  code: string;
  isStreaming: boolean;
}

export function AiMermaidDiagram({ code, isStreaming }: AiMermaidDiagramProps) {
  const reactId = useId();
  const idPrefix = `ar-mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [palette, setPalette] = useState<DiagramPalette>('colorful');
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [renderedSvg, setRenderedSvg] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const inlineSvgRef = useRef<HTMLDivElement | null>(null);
  const modalSvgRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCodeRef = useRef<string>('');
  const lastPaletteRef = useRef<DiagramPalette>(palette);

  const isLightCanvas =
    PALETTE_OPTIONS.find((opt) => opt.key === palette)?.isLightCanvas ?? false;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      return undefined;
    }
    if (
      lastCodeRef.current === trimmed &&
      lastPaletteRef.current === palette &&
      renderedSvg
    ) {
      return undefined;
    }

    let cancelled = false;
    const delayMs = isStreaming ? 350 : 0;

    const timer = setTimeout(() => {
      setIsRendering(true);
      void enqueueMermaidRender(idPrefix, trimmed, palette)
        .then((svg) => {
          if (cancelled) return;
          lastCodeRef.current = trimmed;
          lastPaletteRef.current = palette;
          setRenderedSvg(svg);
          setRenderError(null);
          setIsRendering(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setIsRendering(false);
          if (!isStreaming) {
            const msg =
              err instanceof Error ? err.message : 'Invalid Mermaid syntax';
            setRenderError(msg);
          }
        });
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, idPrefix, isStreaming, palette, renderedSvg]);

  useEffect(() => {
    if (viewMode === 'preview' && renderedSvg) {
      injectSanitizedSvg(inlineSvgRef.current, renderedSvg, true, palette);
    }
  }, [palette, renderedSvg, viewMode]);

  useEffect(() => {
    if (isExpanded && renderedSvg) {
      injectSanitizedSvg(modalSvgRef.current, renderedSvg, false, palette);
    }
  }, [isExpanded, palette, renderedSvg]);

  // Configure declarative light-dismiss on <dialog> + fallback for unsupported browsers.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }
    dialog.setAttribute('closedby', 'any');

    const handleClose = () => {
      setIsExpanded(false);
    };
    dialog.addEventListener('close', handleClose);

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    };

    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('click', handleBackdropClick);
      }
    };
  }, []);

  const handleOpenModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !renderedSvg) return;
    setIsExpanded(true);
    if (!dialog.open) {
      dialog.showModal();
    }
  }, [renderedSvg]);

  const handleCloseModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setIsExpanded(false);
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }, [code]);

  const handleDownloadSvg = useCallback(() => {
    if (!renderedSvg) return;
    const svgEl = sanitizeSvgDocument(renderedSvg);
    if (!svgEl) return;
    enhanceSvgNode(svgEl, palette);
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([serialized], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ar-imms-diagram-${palette}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [palette, renderedSvg]);

  const showCodeFallback = Boolean(renderError) && !isStreaming;
  const effectiveView: 'preview' | 'code' = showCodeFallback
    ? 'code'
    : viewMode;

  return (
    <div className="my-2 overflow-hidden rounded-md border border-border bg-surface-2/60">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border bg-surface-2 px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            Mermaid
          </span>
          <div
            role="group"
            aria-label="Diagram view mode"
            className="inline-flex rounded border border-border bg-background/60 p-0.5"
          >
            <button
              type="button"
              aria-pressed={effectiveView === 'preview'}
              disabled={showCodeFallback}
              onClick={() => setViewMode('preview')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                effectiveView === 'preview'
                  ? 'bg-surface-3 text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Eye className="size-3" aria-hidden="true" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              aria-pressed={effectiveView === 'code'}
              onClick={() => setViewMode('code')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                effectiveView === 'code'
                  ? 'bg-surface-3 text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Code2 className="size-3" aria-hidden="true" />
              <span>Code</span>
            </button>
          </div>
          <label className="inline-flex items-center gap-1 rounded border border-border bg-background/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
            <Palette className="size-3 shrink-0" aria-hidden="true" />
            <span className="sr-only">Mermaid diagram theme</span>
            <select
              aria-label="Mermaid diagram theme"
              value={palette}
              disabled={showCodeFallback}
              onChange={(e) => setPalette(e.target.value as DiagramPalette)}
              className="cursor-pointer bg-transparent font-medium text-foreground focus:outline-none disabled:opacity-40"
            >
              {PALETTE_OPTIONS.map((opt) => (
                <option
                  key={opt.key}
                  value={opt.key}
                  className="bg-surface-1 text-foreground"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={copied ? 'Copied Mermaid code' : 'Copy Mermaid code'}
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border border-border bg-background/60 px-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="size-3 text-neon-green" aria-hidden="true" />
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={!renderedSvg}
            aria-label="Download diagram as SVG"
            title="Download SVG"
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-background/60 text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Download className="size-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleOpenModal}
            disabled={!renderedSvg}
            aria-label="Expand Mermaid diagram"
            title="Expand diagram"
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded border border-border bg-background/60 text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Maximize2 className="size-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {showCodeFallback ? (
        <p className="flex items-center gap-1.5 border-b border-amber/30 bg-amber/10 px-2.5 py-1.5 text-[11px] text-amber">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Could not render Mermaid diagram — showing source</span>
        </p>
      ) : null}

      {effectiveView === 'code' ? (
        <pre className="custom-scrollbar max-h-72 overflow-auto bg-background/80 p-2.5 font-mono text-[11px] leading-relaxed text-foreground/90">
          <code>{code}</code>
        </pre>
      ) : (
        <div
          className={`custom-scrollbar overflow-x-auto p-3 transition-colors ${
            isLightCanvas ? 'bg-white' : 'bg-[#0f172a]'
          }`}
        >
          {renderedSvg ? (
            <div ref={inlineSvgRef} className="min-w-0" />
          ) : (
            <p
              className={`py-4 text-center font-mono text-[11px] ${
                isLightCanvas ? 'text-slate-600' : 'text-muted-foreground'
              }`}
            >
              {isRendering || isStreaming
                ? 'Rendering Mermaid diagram…'
                : 'Preparing diagram…'}
            </p>
          )}
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-label="Expanded Mermaid diagram"
        className="m-auto h-[88vh] w-[92vw] max-w-6xl overflow-hidden rounded-lg border border-border bg-surface-1 p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-xs open:flex open:flex-col"
      >
        <TransformWrapper
          initialScale={1}
          minScale={0.25}
          maxScale={4}
          centerOnInit
          wheel={{ step: 0.15 }}
        >
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                    <span className="rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                      Mermaid
                    </span>
                    <span>Interactive Preview</span>
                  </span>
                  <div
                    role="group"
                    aria-label="Modal diagram theme"
                    className="inline-flex rounded border border-border bg-background/60 p-0.5"
                  >
                    {PALETTE_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={palette === opt.key}
                        onClick={() => setPalette(opt.key)}
                        className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          palette === opt.key
                            ? 'bg-surface-3 text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => zoomOut()}
                    aria-label="Zoom out"
                    title="Zoom out"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background/70 text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ZoomOut className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTransform()}
                    aria-label="Reset zoom to 100%"
                    title="Reset zoom"
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-background/70 px-2 font-mono text-[11px] text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <RotateCcw className="size-3" aria-hidden="true" />
                    <span>100%</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomIn()}
                    aria-label="Zoom in"
                    title="Zoom in"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background/70 text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ZoomIn className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    aria-label={
                      copied ? 'Copied Mermaid code' : 'Copy Mermaid code'
                    }
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-background/70 px-2 text-[11px] font-medium text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {copied ? (
                      <Check
                        className="size-3.5 text-neon-green"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    disabled={!renderedSvg}
                    aria-label="Download diagram as SVG"
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-background/70 px-2 text-[11px] font-medium text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    aria-label="Close expanded diagram"
                    title="Close"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background/70 text-foreground hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Minimize2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className={`min-h-0 flex-1 overflow-hidden transition-colors ${
                  isLightCanvas ? 'bg-white' : 'bg-[#0f172a]'
                }`}
              >
                <TransformComponent
                  wrapperStyle={{ width: '100%', height: '100%' }}
                  contentStyle={{
                    minWidth: '100%',
                    minHeight: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px',
                  }}
                >
                  <div ref={modalSvgRef} />
                </TransformComponent>
              </div>
            </>
          )}
        </TransformWrapper>
      </dialog>
    </div>
  );
}
