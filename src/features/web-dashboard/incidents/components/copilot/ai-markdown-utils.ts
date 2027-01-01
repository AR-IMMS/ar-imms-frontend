const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const UNSAFE_SVG_TAGS = new Set(['script', 'iframe', 'object', 'embed']);

export function sanitizeLinkHref(href: string | undefined): string | null {
  if (!href) {
    return null;
  }
  const trimmed = href.trim();
  if (!trimmed) {
    return null;
  }
  if (
    trimmed.startsWith('#') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_PROTOCOLS.has(parsed.protocol.toLowerCase()) ? trimmed : null;
  } catch {
    return null;
  }
}

export function extractCodeLanguage(
  className: string | undefined
): string | null {
  if (!className) {
    return null;
  }
  const match = /(?:^|\s)language-([^\s]+)/i.exec(className);
  if (!match?.[1]) {
    return null;
  }
  return match[1].toLowerCase();
}

function isUnsafeUriValue(value: string): boolean {
  const normalized = value.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html')
  );
}

/**
 * Parses Mermaid-generated SVG markup into a sanitized SVGSVGElement.
 * Preserves <foreignObject> so flowchart labels remain intact while removing
 * executable elements, event handler attributes, and unsafe URI schemes.
 */
export function sanitizeSvgDocument(svgMarkup: string): SVGSVGElement | null {
  if (typeof DOMParser === 'undefined' || !svgMarkup.trim()) {
    return null;
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  if (doc.querySelector('parsererror')) {
    return null;
  }
  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    return null;
  }

  const descendants = Array.from(root.querySelectorAll('*'));
  for (const el of descendants) {
    const tag = el.tagName.toLowerCase();
    if (UNSAFE_SVG_TAGS.has(tag)) {
      el.remove();
      continue;
    }
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (
        (name === 'href' || name === 'xlink:href' || name === 'src') &&
        isUnsafeUriValue(attr.value)
      ) {
        el.removeAttribute(attr.name);
      }
    }
  }

  const rootAttrs = Array.from(root.attributes);
  for (const attr of rootAttrs) {
    if (attr.name.toLowerCase().startsWith('on')) {
      root.removeAttribute(attr.name);
    }
  }

  return root as unknown as SVGSVGElement;
}
