import type { FlowNode, FlowEdge, NodeShape, EdgeRouting, LineStyle, ArrowType } from '../types';
import type { Action } from '../state/actions';

interface Props {
  nodes:           FlowNode[];
  edges:           FlowEdge[];
  selectedNodeIds: string[];
  selectedEdgeIds: string[];
  dispatch:        (a: Action) => void;
}

const FILL_PRESETS = [
  '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444',
  '#f59e0b', '#10b981', '#06b6d4', '#6366f1',
  '#14b8a6', '#f97316', '#84cc16', '#475569',
];

export default function PropertiesPanel({ nodes, edges, selectedNodeIds, selectedEdgeIds, dispatch }: Props) {
  const node = selectedNodeIds.length === 1 ? nodes.find(n => n.id === selectedNodeIds[0]) : null;
  const edge = selectedEdgeIds.length === 1 ? edges.find(e => e.id === selectedEdgeIds[0]) : null;

  if (node) return <NodeProps node={node} dispatch={dispatch} />;
  if (edge) return <EdgeProps edge={edge} dispatch={dispatch} />;
  return <EmptyState />;
}

/* ─── Node properties ─── */
function NodeProps({ node, dispatch }: { node: FlowNode; dispatch: (a: Action) => void }) {
  const set = (updates: Partial<FlowNode>) =>
    dispatch({ type: 'UPDATE_NODE', payload: { id: node.id, ...updates } });

  return (
    <div className="sidebar sidebar-right">
      <div className="sidebar-section-title">Node</div>

      <div className="prop-group">
        <label className="prop-label">Label</label>
        <textarea
          className="prop-input prop-textarea"
          value={node.label}
          onChange={e => set({ label: e.target.value })}
          rows={3}
        />
      </div>

      <div className="prop-group">
        <label className="prop-label">Shape</label>
        <select className="prop-input" value={node.shape} onChange={e => set({ shape: e.target.value as NodeShape })}>
          <option value="rectangle">Rectangle</option>
          <option value="roundedRect">Rounded Rect</option>
          <option value="diamond">Diamond</option>
          <option value="ellipse">Ellipse</option>
          <option value="parallelogram">Parallelogram</option>
          <option value="hexagon">Hexagon</option>
        </select>
      </div>

      <div className="prop-row">
        <div className="prop-group">
          <label className="prop-label">Width</label>
          <input className="prop-input" type="number" value={node.width} min={40}
            onChange={e => set({ width: Math.max(40, +e.target.value) })} />
        </div>
        <div className="prop-group">
          <label className="prop-label">Height</label>
          <input className="prop-input" type="number" value={node.height} min={30}
            onChange={e => set({ height: Math.max(30, +e.target.value) })} />
        </div>
      </div>

      <ColorPicker label="Fill Color" value={node.fillColor} onChange={v => set({ fillColor: v })} />
      <ColorPicker label="Stroke Color" value={node.strokeColor} onChange={v => set({ strokeColor: v })} />
      <ColorPicker label="Text Color" value={node.textColor} onChange={v => set({ textColor: v })} />
    </div>
  );
}

/* ─── Edge properties ─── */
function EdgeProps({ edge, dispatch }: { edge: FlowEdge; dispatch: (a: Action) => void }) {
  const set = (updates: Partial<FlowEdge>) =>
    dispatch({ type: 'UPDATE_EDGE', payload: { id: edge.id, ...updates } });

  return (
    <div className="sidebar sidebar-right">
      <div className="sidebar-section-title">Edge</div>

      <div className="prop-group">
        <label className="prop-label">Label</label>
        <textarea
          className="prop-input prop-textarea"
          value={edge.label}
          onChange={e => set({ label: e.target.value })}
          rows={2}
        />
      </div>

      <div className="prop-group">
        <label className="prop-label">Routing</label>
        <select className="prop-input" value={edge.routing} onChange={e => set({ routing: e.target.value as EdgeRouting })}>
          <option value="straight">Straight</option>
          <option value="curved">Curved</option>
          <option value="orthogonal">Orthogonal</option>
        </select>
      </div>

      <div className="prop-group">
        <label className="prop-label">Line Style</label>
        <select className="prop-input" value={edge.lineStyle} onChange={e => set({ lineStyle: e.target.value as LineStyle })}>
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </select>
      </div>

      <div className="prop-row">
        <div className="prop-group">
          <label className="prop-label">Start Arrow</label>
          <select className="prop-input" value={edge.startArrow} onChange={e => set({ startArrow: e.target.value as ArrowType })}>
            <option value="none">None</option>
            <option value="classic">Classic</option>
            <option value="open">Open</option>
            <option value="block">Block</option>
          </select>
        </div>
        <div className="prop-group">
          <label className="prop-label">End Arrow</label>
          <select className="prop-input" value={edge.endArrow} onChange={e => set({ endArrow: e.target.value as ArrowType })}>
            <option value="none">None</option>
            <option value="classic">Classic</option>
            <option value="open">Open</option>
            <option value="block">Block</option>
          </select>
        </div>
      </div>

      <div className="prop-group">
        <label className="prop-label">Stroke Width</label>
        <input className="prop-input" type="number" value={edge.strokeWidth} min={1} max={6}
          onChange={e => set({ strokeWidth: Math.min(6, Math.max(1, +e.target.value)) })} />
      </div>

      <ColorPicker label="Color" value={edge.color} onChange={v => set({ color: v })} />
    </div>
  );
}

/* ─── Reusable color picker row ─── */
function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="prop-group">
      <label className="prop-label">{label}</label>
      <div className="color-input-wrap">
        <input type="color" value={value} onChange={e => onChange(e.target.value)} />
        <div className="color-presets">
          {FILL_PRESETS.map(c => (
            <div
              key={c}
              className="color-swatch"
              style={{ background: c, borderColor: c === value ? '#fff' : undefined }}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Empty state ─── */
function EmptyState() {
  return (
    <div className="sidebar sidebar-right">
      <div className="empty-state">
        <div className="icon">✦</div>
        <p>Select a node or edge to edit its properties here.</p>
      </div>
    </div>
  );
}
