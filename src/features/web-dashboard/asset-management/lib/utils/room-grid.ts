import type { RoomMapCell, RoomMapRack } from '@/types/asset-topology';
import type { RackRotation } from '@/types/assets';
import { RACK_ROTATIONS } from '../constant';

/** Builds a stable map/set lookup key for a grid cell. */
export function cellKey(column: number, row: number): string {
  return `${column}:${row}`;
}

/** Formats grid coordinates for display, e.g. `C1·R2`. */
export function formatCellLabel(column: number, row: number): string {
  return `C${column}·R${row}`;
}

/** Returns the next clockwise 90-degree Rack rotation. */
export function getNextRackRotation(current: RackRotation): RackRotation {
  const index = RACK_ROTATIONS.indexOf(current);
  if (index === -1) {
    return RACK_ROTATIONS[0];
  }
  return RACK_ROTATIONS[(index + 1) % RACK_ROTATIONS.length];
}

/**
 * Generates visual row indices from top to bottom for a `lower-left` origin
 * grid (`rows - 1` down to `0`).
 */
export function getVisualRowsDescending(rowCount: number): number[] {
  if (!Number.isInteger(rowCount) || rowCount <= 0) {
    return [];
  }
  return Array.from({ length: rowCount }, (_, idx) => rowCount - 1 - idx);
}

/** Builds a fast lookup set of walkway cell keys. */
export function buildWalkwaySet(cells: readonly RoomMapCell[]): Set<string> {
  const set = new Set<string>();
  for (const cell of cells) {
    set.add(cellKey(cell.column, cell.row));
  }
  return set;
}

/** Toggles a cell in a walkway list without mutating the source array. */
export function toggleWalkwayCell(
  cells: readonly RoomMapCell[],
  target: RoomMapCell
): RoomMapCell[] {
  const targetKey = cellKey(target.column, target.row);
  const exists = cells.some(
    (cell) => cellKey(cell.column, cell.row) === targetKey
  );

  if (exists) {
    return cells.filter((cell) => cellKey(cell.column, cell.row) !== targetKey);
  }

  return [...cells, { column: target.column, row: target.row }];
}

/** Compares two walkway cell sets regardless of array ordering. */
export function areWalkwayCellListsEqual(
  a: readonly RoomMapCell[],
  b: readonly RoomMapCell[]
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const setA = buildWalkwaySet(a);
  if (setA.size !== b.length) {
    return false;
  }
  return b.every((cell) => setA.has(cellKey(cell.column, cell.row)));
}

/** Indexes placed Room map racks by their `column:row` cell key. */
export function buildRackPositionMap(
  racks: readonly RoomMapRack[]
): Map<string, RoomMapRack> {
  const map = new Map<string, RoomMapRack>();
  for (const rack of racks) {
    map.set(cellKey(rack.column, rack.row), rack);
  }
  return map;
}
