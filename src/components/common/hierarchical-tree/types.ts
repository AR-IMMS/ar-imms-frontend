export interface NodeLeaf {
  id: string;
  displayName: string;
}

export interface RackGroup {
  id: string;
  displayName: string;
}

export type TreeSelectionMode = 'topology' | 'monitoring';
export type TreeNodeSearchScope = 'all' | 'placed';

export interface HierarchicalTreeProps {
  maxLevel?: 'rack' | 'node';
  selectionMode?: TreeSelectionMode;
  nodeSearchScope?: TreeNodeSearchScope;
  enableNodeSearch?: boolean;
  /** Includes unplaced racks plus retired racks/rooms in API search results. */
  includeArchivedInSearch?: boolean;
  searchPlaceholder?: string;
  autoExpandToNodeCode?: string | null;
  containerClassName?: string;
  panelClassName?: string;
  emptyStateText?: string;
  /** Shows create/edit controls for Sites and Rooms (Asset Management only). */
  enableTopologyActions?: boolean;
  /** Hides the floating collapse toggle when hosted inside a docked rail header. */
  hideCollapseButton?: boolean;
  /** Clears asset selection store when unmounting (default true for route isolation). */
  resetOnUnmount?: boolean;
}
