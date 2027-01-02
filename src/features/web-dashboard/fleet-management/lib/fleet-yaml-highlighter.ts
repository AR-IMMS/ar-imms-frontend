export type YamlTokenType =
  | 'comment'
  | 'key'
  | 'env'
  | 'string'
  | 'number'
  | 'boolean'
  | 'punctuation'
  | 'plain';

export interface YamlToken {
  type: YamlTokenType;
  text: string;
}

const ENV_PLACEHOLDER_PATTERN = /(\$\{(?:env:)?[A-Z0-9_]+\})/g;
const BOOLEAN_OR_NULL_PATTERN = /^(?:true|false|null|~)$/i;
const NUMBER_PATTERN = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function pushWithEnvSplit(
  tokens: YamlToken[],
  text: string,
  baseType: YamlTokenType
) {
  if (!text) return;
  const parts = text.split(ENV_PLACEHOLDER_PATTERN);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('${') && part.endsWith('}')) {
      tokens.push({ type: 'env', text: part });
    } else {
      tokens.push({ type: baseType, text: part });
    }
  }
}

function findInlineCommentIndex(line: string): number {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\' && quote === '"') {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1] ?? ''))) {
      return i;
    }
  }
  return -1;
}

function tokenizeScalar(rawValue: string, tokens: YamlToken[]) {
  const leadingMatch = rawValue.match(/^\s*/);
  const leading = leadingMatch?.[0] ?? '';
  const trimmed = rawValue.slice(leading.length);
  const trailingMatch = trimmed.match(/\s*$/);
  const trailing = trailingMatch?.[0] ?? '';
  const value = trimmed.slice(0, trimmed.length - trailing.length);

  if (leading) tokens.push({ type: 'plain', text: leading });
  if (!value) return;

  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    pushWithEnvSplit(tokens, value, 'string');
  } else if (BOOLEAN_OR_NULL_PATTERN.test(value)) {
    tokens.push({ type: 'boolean', text: value });
  } else if (NUMBER_PATTERN.test(value)) {
    tokens.push({ type: 'number', text: value });
  } else if (
    value === '{}' ||
    value === '[]' ||
    value === '|' ||
    value === '>'
  ) {
    tokens.push({ type: 'punctuation', text: value });
  } else {
    pushWithEnvSplit(tokens, value, 'string');
  }

  if (trailing) tokens.push({ type: 'plain', text: trailing });
}

/**
 * Lightweight zero-dependency YAML line tokenizer for safe React span rendering.
 * Highlights comments, mapping keys, `${env:VAR}` placeholders, strings, numbers, and booleans.
 */
export function tokenizeYamlLine(line: string): YamlToken[] {
  if (!line) {
    return [];
  }

  const commentIdx = findInlineCommentIndex(line);
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens: YamlToken[] = [];

  if (codePart) {
    const indentMatch = codePart.match(/^(\s*)(.*)$/);
    const indent = indentMatch?.[1] ?? '';
    let rest = indentMatch?.[2] ?? '';

    if (indent) {
      tokens.push({ type: 'plain', text: indent });
    }

    // Leading list item marker (`- `)
    if (rest.startsWith('- ') || rest === '-') {
      tokens.push({ type: 'punctuation', text: rest[0] });
      rest = rest.slice(1);
      const afterDashMatch = rest.match(/^(\s*)(.*)$/);
      if (afterDashMatch?.[1]) {
        tokens.push({ type: 'plain', text: afterDashMatch[1] });
      }
      rest = afterDashMatch?.[2] ?? '';
    }

    // Mapping key (`foo_bar/id: value`)
    const keyMatch = rest.match(/^([A-Za-z0-9_./"@-]+)(\s*:)(.*)$/);
    if (keyMatch && (keyMatch[3] === '' || /^\s/.test(keyMatch[3] ?? ''))) {
      tokens.push({ type: 'key', text: keyMatch[1] });
      tokens.push({ type: 'punctuation', text: keyMatch[2] });
      tokenizeScalar(keyMatch[3] ?? '', tokens);
    } else if (rest) {
      tokenizeScalar(rest, tokens);
    }
  }

  if (commentPart) {
    tokens.push({ type: 'comment', text: commentPart });
  }

  return tokens;
}
