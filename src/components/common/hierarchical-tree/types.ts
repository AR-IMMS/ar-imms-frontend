export interface NodeLeaf {
  id: string;
  displayName: string;
}

export interface RackGroup {
  id: string;
  displayName: string;
}

export interface HierarchicalTreeProps {
  maxLevel?: 'rack' | 'node';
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
