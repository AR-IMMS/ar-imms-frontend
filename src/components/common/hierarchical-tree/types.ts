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
}
