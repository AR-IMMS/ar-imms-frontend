import type {
  FleetCatalogComponent,
  FleetComposerGraph,
  FleetComposerSignal,
} from '@/types/fleet-config';
import type {
  FleetNodeConfig,
  FleetNodeRef,
} from '../../lib/fleet-composer-graph';

export interface ComposerWorkspaceProps {
  graph: FleetComposerGraph;
  catalog: FleetCatalogComponent[];
  activeSignal: FleetComposerSignal | null;
  selectedNode: FleetNodeRef | null;
  onSelectSignal: (_signal: FleetComposerSignal) => void;
  onAddSignal: (_signal: FleetComposerSignal) => void;
  onRemoveSignal: (_signal: FleetComposerSignal) => void;
  onSelectNode: (_ref: FleetNodeRef | null) => void;
  onConfigChange: (_ref: FleetNodeRef, _config: FleetNodeConfig) => void;
  onToggleWire: (_signal: FleetComposerSignal, _ref: FleetNodeRef) => void;
  onRemoveNode: (_ref: FleetNodeRef) => void;
}
