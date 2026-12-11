export type FleetYamlDiffLineType = 'unchanged' | 'added' | 'removed';

export interface FleetYamlDiffLine {
  type: FleetYamlDiffLineType;
  oldLine?: number;
  newLine?: number;
  text: string;
}

export interface FleetYamlDiffResult {
  lines: FleetYamlDiffLine[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
}

const MAX_LCS_CELLS = 250_000;

function splitNormalizedLines(yaml: string): string[] {
  if (!yaml) {
    return [];
  }
  return yaml.replace(/\r\n/g, '\n').split('\n');
}

function buildFallbackMiddleLines(
  prevMid: string[],
  currMid: string[],
  prevStartLine: number,
  currStartLine: number
): FleetYamlDiffLine[] {
  const lines: FleetYamlDiffLine[] = [];
  prevMid.forEach((text, index) => {
    lines.push({
      type: 'removed',
      oldLine: prevStartLine + index,
      text,
    });
  });
  currMid.forEach((text, index) => {
    lines.push({
      type: 'added',
      newLine: currStartLine + index,
      text,
    });
  });
  return lines;
}

function buildLcsMiddleLines(
  prevMid: string[],
  currMid: string[],
  prevStartLine: number,
  currStartLine: number
): FleetYamlDiffLine[] {
  const m = prevMid.length;
  const n = currMid.length;
  if (m === 0 && n === 0) {
    return [];
  }
  if (m * n > MAX_LCS_CELLS) {
    return buildFallbackMiddleLines(
      prevMid,
      currMid,
      prevStartLine,
      currStartLine
    );
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    for (let j = n - 1; j >= 0; j -= 1) {
      if (prevMid[i] === currMid[j]) {
        row[j] = nextRow[j + 1] + 1;
      } else {
        row[j] = nextRow[j] >= row[j + 1] ? nextRow[j] : row[j + 1];
      }
    }
  }

  const lines: FleetYamlDiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (prevMid[i] === currMid[j]) {
      lines.push({
        type: 'unchanged',
        oldLine: prevStartLine + i,
        newLine: currStartLine + j,
        text: prevMid[i],
      });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        type: 'removed',
        oldLine: prevStartLine + i,
        text: prevMid[i],
      });
      i += 1;
    } else {
      lines.push({
        type: 'added',
        newLine: currStartLine + j,
        text: currMid[j],
      });
      j += 1;
    }
  }
  while (i < m) {
    lines.push({
      type: 'removed',
      oldLine: prevStartLine + i,
      text: prevMid[i],
    });
    i += 1;
  }
  while (j < n) {
    lines.push({
      type: 'added',
      newLine: currStartLine + j,
      text: currMid[j],
    });
    j += 1;
  }
  return lines;
}

/**
 * Computes a deterministic line-level unified diff between two YAML strings.
 */
export function computeYamlLineDiff(
  previousYaml: string,
  currentYaml: string
): FleetYamlDiffResult {
  const prevLines = splitNormalizedLines(previousYaml);
  const currLines = splitNormalizedLines(currentYaml);

  let prefixLen = 0;
  while (
    prefixLen < prevLines.length &&
    prefixLen < currLines.length &&
    prevLines[prefixLen] === currLines[prefixLen]
  ) {
    prefixLen += 1;
  }

  let suffixLen = 0;
  while (
    suffixLen < prevLines.length - prefixLen &&
    suffixLen < currLines.length - prefixLen &&
    prevLines[prevLines.length - 1 - suffixLen] ===
      currLines[currLines.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const prefixLines: FleetYamlDiffLine[] = [];
  for (let i = 0; i < prefixLen; i += 1) {
    prefixLines.push({
      type: 'unchanged',
      oldLine: i + 1,
      newLine: i + 1,
      text: prevLines[i],
    });
  }

  const middleLines = buildLcsMiddleLines(
    prevLines.slice(prefixLen, prevLines.length - suffixLen),
    currLines.slice(prefixLen, currLines.length - suffixLen),
    prefixLen + 1,
    prefixLen + 1
  );

  const suffixLines: FleetYamlDiffLine[] = [];
  const prevSuffixStart = prevLines.length - suffixLen;
  const currSuffixStart = currLines.length - suffixLen;
  for (let k = 0; k < suffixLen; k += 1) {
    suffixLines.push({
      type: 'unchanged',
      oldLine: prevSuffixStart + k + 1,
      newLine: currSuffixStart + k + 1,
      text: prevLines[prevSuffixStart + k],
    });
  }

  const lines = [...prefixLines, ...middleLines, ...suffixLines];
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;
  for (const line of lines) {
    if (line.type === 'added') {
      addedCount += 1;
    } else if (line.type === 'removed') {
      removedCount += 1;
    } else {
      unchangedCount += 1;
    }
  }

  return { lines, addedCount, removedCount, unchangedCount };
}
