/* ─── Node ─── */
export type NodeShape =
  | 'rectangle'
  | 'roundedRect'
  | 'diamond'
  | 'ellipse'
  | 'parallelogram'
  | 'hexagon';

export type PortSide = 'top' | 'right' | 'bottom' | 'left';

export interface FlowNode {
  id: string;
  shape: NodeShape;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fillColor: string;
  strokeColor: string;
  textColor: string;
}

/* ─── Edge ─── */
export type EdgeRouting = 'straight' | 'curved' | 'orthogonal';
export type LineStyle   = 'solid' | 'dashed' | 'dotted';
export type ArrowType   = 'classic' | 'open' | 'block' | 'none';

export interface FlowEdge {
  id: string;
  sourceId: string;
  sourcePort: PortSide;
  targetId: string;
  targetPort: PortSide;
  routing: EdgeRouting;
  lineStyle: LineStyle;
  color: string;
  strokeWidth: number;
  startArrow: ArrowType;
  endArrow: ArrowType;
  label: string;
}

/* ─── State ─── */
export interface FlowchartState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  selectedNodeIds: string[];
  selectedEdgeIds: string[];
}

/* ─── Defaults ─── */
export const SHAPE_DEFAULTS: Record<NodeShape, {
  width: number;
  height: number;
  fillColor: string;
  strokeColor: string;
}> = {
  rectangle:     { width: 160, height: 58, fillColor: '#4a90d9', strokeColor: '#357ab8' },
  roundedRect:   { width: 160, height: 58, fillColor: '#5dade2', strokeColor: '#2e86c1' },
  diamond:       { width: 170, height: 95, fillColor: '#f39c12', strokeColor: '#d68910' },
  ellipse:       { width: 140, height: 56, fillColor: '#27ae60', strokeColor: '#1e8449' },
  parallelogram: { width: 170, height: 58, fillColor: '#9b59b6', strokeColor: '#7d3c98' },
  hexagon:       { width: 150, height: 64, fillColor: '#e74c3c', strokeColor: '#c0392b' },
};

export const DEFAULT_EDGE: Omit<FlowEdge, 'id' | 'sourceId' | 'sourcePort' | 'targetId' | 'targetPort'> = {
  routing:    'curved',
  lineStyle:  'solid',
  color:      '#94a3b8',
  strokeWidth: 2,
  startArrow: 'none',
  endArrow:   'classic',
  label:      '',
};

export const GRID_MINOR = 20;
export const GRID_MAJOR = 100;
export const SNAP_SIZE  = 20;
