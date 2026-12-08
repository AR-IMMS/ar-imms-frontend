/** Formats millimetres as metres with one decimal, e.g. 6000 -> "6.0 m". */
export function mmToMetres(mm: number): string {
  return `${(mm / 1000).toFixed(1)} m`;
}

/** e.g. "6.0 m × 4.0 m" */
export function formatRoomSize(widthMm: number, depthMm: number): string {
  return `${mmToMetres(widthMm)} × ${mmToMetres(depthMm)}`;
}

/** Number of whole grid cells that fit a Room dimension. */
export function gridCellCount(sizeMm: number, snapMm: number): number {
  if (!Number.isFinite(sizeMm) || !Number.isFinite(snapMm) || snapMm <= 0) {
    return 0;
  }
  return Math.max(0, Math.floor(sizeMm / snapMm));
}
