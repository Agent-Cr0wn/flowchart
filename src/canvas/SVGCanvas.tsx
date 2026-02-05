import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import type { FlowNode, FlowEdge, PortSide } from '../types';
import { SNAP_SIZE } from '../types';
import Grid from './Grid';
import MarkerDefs from './MarkerDefs';
import NodeRenderer, { ResizeCorner } from './NodeRenderer';
import EdgeRenderer from './EdgeRenderer';
import SelectionRect from './SelectionRect';
import InlineEditor from './InlineEditor';
import { hitNode, hitPort, hitEdge, nodesInRect, closestPort } from '../utils/hitTest';
import { updateNode, addEdge, nextNodeId, nextEdgeId, clearSelection, selectNodes, selectEdges, deleteNodes, deleteEdges, moveNodes } from '../state/actions';
import type { Action } from '../state/actions';
import { DEFAULT_EDGE } from '../types';

interface Props {
  state: {
    nodes: FlowNode[];
    edges: FlowEdge[];
    selectedNodeIds: string[];
    selectedEdgeIds: string[];
  };
  dispatch: (a: Action) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Ref callback: parent reads current view center for "add node" */
  viewCenterRef: React.MutableRefObject<{ x: number; y: number }>;
}

/* ─── Gesture modes ─── */
type GestureMode = 'idle' | 'pan' | 'moveNodes' | 'drawEdge' | 'marquee' | 'resizeNode';

interface GestureData {
  mode: GestureMode;
  // pan
  panStartX: number; panStartY: number;
  panStartPanX: number; panStartPanY: number;
  // moveNodes
  dragOffsets: { id: string; startX: number; startY: number }[];
  moveDragStartX: number; moveDragStartY: number;
  moveSnapped: boolean;
  // drawEdge
  edgeSourceId: string;
  edgeSourcePort: PortSide;
  edgeCurrentX: number; edgeCurrentY: number;
  edgeSourceX: number; edgeSourceY: number;
  // marquee
  marqueeStart: { x: number; y: number };
  marqueeCurrent: { x: number; y: number };
  // resizeNode
  resizeNodeId: string;
  resizeCorner: ResizeCorner;
  resizeStartX: number; resizeStartY: number;
  resizeOrigX: number; resizeOrigY: number; resizeOrigW: number; resizeOrigH: number;
}

function freshGesture(): GestureData {
  return {
    mode: 'idle',
    panStartX: 0, panStartY: 0, panStartPanX: 0, panStartPanY: 0,
    dragOffsets: [], moveDragStartX: 0, moveDragStartY: 0, moveSnapped: false,
    edgeSourceId: '', edgeSourcePort: 'top', edgeCurrentX: 0, edgeCurrentY: 0, edgeSourceX: 0, edgeSourceY: 0,
    marqueeStart: { x: 0, y: 0 }, marqueeCurrent: { x: 0, y: 0 },
    resizeNodeId: '', resizeCorner: 'br', resizeStartX: 0, resizeStartY: 0, resizeOrigX: 0, resizeOrigY: 0, resizeOrigW: 0, resizeOrigH: 0,
  };
}

export default function SVGCanvas({
  state, dispatch, undo, redo, canUndo, canRedo, viewCenterRef,
}: Props) {
  const svgRef       = useRef<SVGSVGElement>(null);
  const groupRef     = useRef<SVGGElement>(null);
  const gestureRef   = useRef<GestureData>(freshGesture());
  const panRef       = useRef({ x: 0, y: 0 });
  const zoomRef      = useRef(1);
  const spaceRef     = useRef(false);
  const editingRef   = useRef<string | null>(null);
  const clipboardRef = useRef<{ nodes: FlowNode[]; edges: FlowEdge[] } | null>(null);

  // React state only for things that trigger re-render
  const [editingNodeId, setEditingNodeId]  = useState<string | null>(null);
  const [marqueeBox, setMarqueeBox]        = useState<{ x1:number; y1:number; x2:number; y2:number } | null>(null);
  const [edgePreview, setEdgePreview]      = useState<{ sx:number; sy:number; ex:number; ey:number } | null>(null);
  const [, forceRender]                    = useState(0);

  const { nodes, edges, selectedNodeIds, selectedEdgeIds } = state;
  const nodeMap = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes]);
  const hoveredNodeId = useRef<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  /* ─── Coordinate helpers ─── */
  const toCanvas = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return {
      x: (clientX - r.left - panRef.current.x) / zoomRef.current,
      y: (clientY - r.top  - panRef.current.y) / zoomRef.current,
    };
  }, []);

  const applyTransform = useCallback(() => {
    if (groupRef.current) {
      groupRef.current.setAttribute(
        'transform',
        `translate(${panRef.current.x},${panRef.current.y}) scale(${zoomRef.current})`
      );
    }
  }, []);

  /* ─── Update viewCenterRef whenever pan/zoom changes ─── */
  const updateViewCenter = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    viewCenterRef.current = {
      x: (r.width  / 2 - panRef.current.x) / zoomRef.current,
      y: (r.height / 2 - panRef.current.y) / zoomRef.current,
    };
  }, [viewCenterRef]);

  /* ─── Edge offset computation (parallel edges from same port) ─── */
  const edgeOffsets = useMemo(() => {
    const groups = new Map<string, string[]>();
    edges.forEach(e => {
      const key = `${e.sourceId}-${e.sourcePort}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(e.id);
    });
    const offsets = new Map<string, number>();
    groups.forEach(ids => {
      ids.sort(); // deterministic
      ids.forEach((id, i) => {
        offsets.set(id, (i - (ids.length - 1) / 2) * 14);
      });
    });
    return offsets;
  }, [edges]);

  /* ─── Keyboard events ─── */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Bail out entirely if focus is inside any text input (inline editor OR properties panel)
      const isTyping =
        editingRef.current != null ||
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;

      if (e.key === ' ' && !isTyping) { e.preventDefault(); spaceRef.current = true; }
      const mod = e.ctrlKey || e.metaKey;

      // Copy
      if (mod && e.key.toLowerCase() === 'c' && !isTyping) {
        e.preventDefault();
        const selSet = new Set(selectedNodeIds);
        clipboardRef.current = {
          nodes: nodes.filter(n => selSet.has(n.id)),
          edges: edges.filter(ed => selSet.has(ed.sourceId) && selSet.has(ed.targetId)),
        };
        return;
      }

      // Paste
      if (mod && e.key.toLowerCase() === 'v' && !isTyping) {
        e.preventDefault();
        if (!clipboardRef.current) return;
        const { nodes: srcNodes, edges: srcEdges } = clipboardRef.current;
        const idMap = new Map<string, string>();
        srcNodes.forEach(n => idMap.set(n.id, nextNodeId()));
        srcEdges.forEach(ed => idMap.set(ed.id, nextEdgeId()));

        dispatch({
          type: 'PASTE',
          payload: {
            nodes: srcNodes.map(n => ({ ...n, id: idMap.get(n.id)!, x: n.x + 30, y: n.y + 30 })),
            edges: srcEdges.map(ed => ({
              ...ed,
              id:       idMap.get(ed.id)!,
              sourceId: idMap.get(ed.sourceId)!,
              targetId: idMap.get(ed.targetId)!,
            })),
          },
        });
        return;
      }

      // Delete
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping) {
        e.preventDefault();
        if (selectedNodeIds.length > 0) dispatch(deleteNodes(selectedNodeIds));
        else if (selectedEdgeIds.length > 0) dispatch(deleteEdges(selectedEdgeIds));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') spaceRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [nodes, edges, selectedNodeIds, selectedEdgeIds, dispatch]);

  /* ─── Mouse down ─── */
  const onMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (editingRef.current != null) return; // editing label — ignore

    // Middle mouse or space+left → pan
    if (e.button === 1 || (e.button === 0 && spaceRef.current)) {
      e.preventDefault();
      const g = gestureRef.current;
      g.mode = 'pan';
      g.panStartX = e.clientX;
      g.panStartY = e.clientY;
      g.panStartPanX = panRef.current.x;
      g.panStartPanY = panRef.current.y;
      return;
    }

    if (e.button !== 0) return;

    const pos = toCanvas(e.clientX, e.clientY);

    // Hit test: node?
    const hit = hitNode(nodes, pos.x, pos.y);
    if (hit) {
      // Multi-select toggle
      const additive = e.shiftKey || e.ctrlKey || e.metaKey;
      if (!additive && !selectedNodeIds.includes(hit.id)) {
        dispatch(selectNodes([hit.id]));
      } else if (additive) {
        dispatch(selectNodes([hit.id], true));
      }

      // Start drag — use the IDs that are selected AFTER the select action
      // We need to read them synchronously; since dispatch is async we use
      // the "will-be" set: if additive was toggled, compute it here.
      let dragIds: string[];
      if (additive) {
        const cur = new Set(selectedNodeIds);
        if (cur.has(hit.id)) cur.delete(hit.id); else cur.add(hit.id);
        dragIds = [...cur];
      } else {
        dragIds = selectedNodeIds.includes(hit.id) ? selectedNodeIds : [hit.id];
      }

      const g = gestureRef.current;
      g.mode = 'moveNodes';
      g.moveDragStartX = e.clientX;
      g.moveDragStartY = e.clientY;
      g.moveSnapped = false;
      g.dragOffsets = dragIds.map(id => {
        const n = nodeMap.get(id)!;
        return { id, startX: n.x, startY: n.y };
      });
      return;
    }

    // Hit test: edge?
    const hitE = hitEdge(edges, nodeMap, pos.x, pos.y);
    if (hitE) {
      const additive = e.shiftKey || e.ctrlKey || e.metaKey;
      dispatch(selectEdges([hitE.id], additive));
      return;
    }

    // Empty space → clear + start marquee
    dispatch(clearSelection());
    const g = gestureRef.current;
    g.mode = 'marquee';
    g.marqueeStart = pos;
    g.marqueeCurrent = pos;
    setMarqueeBox({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
  }, [nodes, edges, nodeMap, selectedNodeIds, dispatch, toCanvas]);

  /* ─── Mouse move ─── */
  const onMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const g = gestureRef.current;

    if (g.mode === 'pan') {
      const dx = e.clientX - g.panStartX;
      const dy = e.clientY - g.panStartY;
      panRef.current.x = g.panStartPanX + dx;
      panRef.current.y = g.panStartPanY + dy;
      applyTransform();
      updateViewCenter();
      return;
    }

    if (g.mode === 'moveNodes') {
      const pos = toCanvas(e.clientX, e.clientY);
      const startPos = toCanvas(g.moveDragStartX, g.moveDragStartY);
      let dx = pos.x - startPos.x;
      let dy = pos.y - startPos.y;

      // Snap
      if (g.dragOffsets.length > 0) {
        const first = g.dragOffsets[0];
        const targetX = first.startX + dx;
        const targetY = first.startY + dy;
        const snappedX = Math.round(targetX / SNAP_SIZE) * SNAP_SIZE;
        const snappedY = Math.round(targetY / SNAP_SIZE) * SNAP_SIZE;
        dx = snappedX - first.startX;
        dy = snappedY - first.startY;
      }

      // Dispatch moves directly as absolute positions via UPDATE_NODE
      g.dragOffsets.forEach(({ id, startX, startY }) => {
        dispatch({ type: 'UPDATE_NODE', payload: { id, x: startX + dx, y: startY + dy } });
      });
      return;
    }

    if (g.mode === 'drawEdge') {
      const pos = toCanvas(e.clientX, e.clientY);
      g.edgeCurrentX = pos.x;
      g.edgeCurrentY = pos.y;
      setEdgePreview({ sx: g.edgeSourceX, sy: g.edgeSourceY, ex: pos.x, ey: pos.y });
      return;
    }

    if (g.mode === 'marquee') {
      const pos = toCanvas(e.clientX, e.clientY);
      g.marqueeCurrent = pos;
      setMarqueeBox({ x1: g.marqueeStart.x, y1: g.marqueeStart.y, x2: pos.x, y2: pos.y });
      return;
    }

    if (g.mode === 'resizeNode') {
      const pos = toCanvas(e.clientX, e.clientY);
      const dx = pos.x - g.resizeStartX;
      const dy = pos.y - g.resizeStartY;
      const c = g.resizeCorner;

      let newW = g.resizeOrigW + (c === 'tr' || c === 'br' ?  dx : -dx);
      let newH = g.resizeOrigH + (c === 'bl' || c === 'br' ?  dy : -dy);
      newW = Math.max(40, Math.round(newW / SNAP_SIZE) * SNAP_SIZE);
      newH = Math.max(30, Math.round(newH / SNAP_SIZE) * SNAP_SIZE);

      let newX = g.resizeOrigX;
      let newY = g.resizeOrigY;
      if (c === 'tl' || c === 'bl') newX = g.resizeOrigX + g.resizeOrigW - newW;
      if (c === 'tl' || c === 'tr') newY = g.resizeOrigY + g.resizeOrigH - newH;

      dispatch({ type: 'UPDATE_NODE', payload: { id: g.resizeNodeId, x: newX, y: newY, width: newW, height: newH } });
      return;
    }
  }, [toCanvas, applyTransform, updateViewCenter, dispatch]);

  /* ─── Mouse up ─── */
  const onMouseUp = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const g = gestureRef.current;

    if (g.mode === 'drawEdge') {
      const pos = toCanvas(e.clientX, e.clientY);
      const target = hitNode(nodes, pos.x, pos.y);
      if (target && target.id !== g.edgeSourceId) {
        const tPort = closestPort(target, pos.x, pos.y);
        const edge: FlowEdge = {
          id: nextEdgeId(),
          sourceId: g.edgeSourceId,
          sourcePort: g.edgeSourcePort,
          targetId: target.id,
          targetPort: tPort,
          ...DEFAULT_EDGE,
        };
        dispatch({ type: 'ADD_EDGE', payload: edge });
      }
      setEdgePreview(null);
    }

    if (g.mode === 'marquee') {
      const { marqueeStart: s, marqueeCurrent: c } = g;
      const rx = Math.min(s.x, c.x), ry = Math.min(s.y, c.y);
      const rw = Math.abs(c.x - s.x), rh = Math.abs(c.y - s.y);
      if (rw > 4 && rh > 4) {
        const ids = nodesInRect(nodes, rx, ry, rw, rh);
        if (ids.length > 0) dispatch(selectNodes(ids));
      }
      setMarqueeBox(null);
    }

    gestureRef.current = freshGesture();
  }, [nodes, dispatch, toCanvas]);

  /* ─── Wheel (zoom towards cursor) ─── */
  // Attached via useEffect so we can pass { passive: false } —
  // React's onWheel is passive by default and preventDefault() is a no-op there.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();

      // Canvas coords of mouse BEFORE zoom
      const mx = (e.clientX - r.left - panRef.current.x) / zoomRef.current;
      const my = (e.clientY - r.top  - panRef.current.y) / zoomRef.current;

      const factor = e.deltaY > 0 ? 0.92 : 1 / 0.92;
      const newZoom = Math.min(Math.max(zoomRef.current * factor, 0.08), 12);

      // Adjust pan so (mx, my) stays under the cursor
      panRef.current.x += mx * (zoomRef.current - newZoom);
      panRef.current.y += my * (zoomRef.current - newZoom);
      zoomRef.current = newZoom;

      applyTransform();
      updateViewCenter();
      forceRender(n => n + 1); // update zoom display in toolbar
    };
    svg.addEventListener('wheel', handler, { passive: false });
    return () => svg.removeEventListener('wheel', handler);
  }, [applyTransform, updateViewCenter]);

  /* ─── Port drag start (called by NodeRenderer) ─── */
  const onPortDrag = useCallback((nodeId: string, port: PortSide, e: React.MouseEvent<SVGCircleElement>) => {
    e.stopPropagation();
    const n = nodeMap.get(nodeId);
    if (!n) return;
    // Compute port position
    const portX =
      port === 'left'   ? n.x :
      port === 'right'  ? n.x + n.width :
                          n.x + n.width / 2;
    const portY =
      port === 'top'    ? n.y :
      port === 'bottom' ? n.y + n.height :
                          n.y + n.height / 2;

    const g = gestureRef.current;
    g.mode = 'drawEdge';
    g.edgeSourceId = nodeId;
    g.edgeSourcePort = port;
    g.edgeSourceX = portX;
    g.edgeSourceY = portY;
    g.edgeCurrentX = portX;
    g.edgeCurrentY = portY;
    setEdgePreview({ sx: portX, sy: portY, ex: portX, ey: portY });
  }, [nodeMap]);

  /* ─── Resize drag start (called by NodeRenderer corner handles) ─── */
  const onResizeDrag = useCallback((nodeId: string, corner: ResizeCorner, e: React.MouseEvent<SVGCircleElement>) => {
    e.stopPropagation();
    const n = nodeMap.get(nodeId);
    if (!n) return;
    const pos = toCanvas(e.clientX, e.clientY);
    const g = gestureRef.current;
    g.mode = 'resizeNode';
    g.resizeNodeId = nodeId;
    g.resizeCorner = corner;
    g.resizeStartX = pos.x;
    g.resizeStartY = pos.y;
    g.resizeOrigX = n.x;
    g.resizeOrigY = n.y;
    g.resizeOrigW = n.width;
    g.resizeOrigH = n.height;
  }, [nodeMap, toCanvas]);

  /* ─── Double click → inline edit ─── */
  const onNodeDoubleClick = useCallback((node: FlowNode, e: React.MouseEvent) => {
    e.stopPropagation();
    editingRef.current = node.id;
    setEditingNodeId(node.id);
  }, []);

  const commitEdit = useCallback((id: string, label: string) => {
    dispatch(updateNode(id, { label }));
    editingRef.current = null;
    setEditingNodeId(null);
  }, [dispatch]);

  const cancelEdit = useCallback(() => {
    editingRef.current = null;
    setEditingNodeId(null);
  }, []);

  /* ─── Edge click ─── */
  const onEdgeClick = useCallback((edge: FlowEdge, e: React.MouseEvent) => {
    e.stopPropagation();
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    dispatch(selectEdges([edge.id], additive));
  }, [dispatch]);

  /* ─── Initial transform on mount ─── */
  useEffect(() => {
    applyTransform();
    updateViewCenter();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ─── Expose zoom / pan controls to toolbar via a global ref ─── */
  // Attach helpers to the SVG element for toolbar to call
  useEffect(() => {
    const svg = svgRef.current as any;
    if (!svg) return;
    svg.__flowZoom = () => zoomRef.current;
    svg.__flowSetZoom = (z: number) => {
      const svg2 = svgRef.current;
      if (!svg2) return;
      const r = svg2.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      const mx = (cx - panRef.current.x) / zoomRef.current;
      const my = (cy - panRef.current.y) / zoomRef.current;
      const newZoom = Math.min(Math.max(z, 0.08), 12);
      panRef.current.x += mx * (zoomRef.current - newZoom);
      panRef.current.y += my * (zoomRef.current - newZoom);
      zoomRef.current = newZoom;
      applyTransform();
      updateViewCenter();
      forceRender(n => n + 1);
    };
    svg.__flowFit = () => {
      // Fit all nodes into view
      if (nodes.length === 0) return;
      const minX = Math.min(...nodes.map(n => n.x));
      const maxX = Math.max(...nodes.map(n => n.x + n.width));
      const minY = Math.min(...nodes.map(n => n.y));
      const maxY = Math.max(...nodes.map(n => n.y + n.height));
      const contentW = maxX - minX || 200;
      const contentH = maxY - minY || 200;
      const r = svg2Rect(svgRef.current!);
      const scaleX = r.width  / (contentW + 80);
      const scaleY = r.height / (contentH + 80);
      const newZoom = Math.min(scaleX, scaleY, 2);
      zoomRef.current = newZoom;
      panRef.current.x = (r.width  - contentW * newZoom) / 2 - minX * newZoom;
      panRef.current.y = (r.height - contentH * newZoom) / 2 - minY * newZoom;
      applyTransform();
      updateViewCenter();
      forceRender(n => n + 1);
    };
  });

  /* ─── Render ─── */
  const editingNode = editingNodeId ? nodeMap.get(editingNodeId) : null;

  return (
    <svg
      id="flowchart-svg"
      ref={svgRef}
      width="100%" height="100%"
      style={{ display: 'block', background: '#12121f' }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onContextMenu={e => e.preventDefault()}
    >
      <g ref={groupRef}>
        <Grid />

        <MarkerDefs edges={edges} />

        {/* Edges (behind nodes) */}
        {edges.map(e => {
          const src = nodeMap.get(e.sourceId);
          const tgt = nodeMap.get(e.targetId);
          if (!src || !tgt) return null;
          return (
            <EdgeRenderer
              key={e.id}
              edge={e}
              source={src}
              target={tgt}
              isSelected={selectedEdgeIds.includes(e.id)}
              offset={edgeOffsets.get(e.id) ?? 0}
              onEdgeClick={onEdgeClick}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map(n => (
          <NodeRenderer
            key={n.id}
            node={n}
            isSelected={selectedNodeIds.includes(n.id)}
            isHovered={hoveredId === n.id}
            onPortDrag={onPortDrag}
            onResizeDrag={onResizeDrag}
            onNodeDoubleClick={onNodeDoubleClick}
            onMouseEnter={id => { hoveredNodeId.current = id; setHoveredId(id); }}
            onMouseLeave={() => { hoveredNodeId.current = null; setHoveredId(null); }}
          />
        ))}

        {/* Inline editor */}
        {editingNode && (
          <InlineEditor
            node={editingNode}
            onCommit={commitEdit}
            onCancel={cancelEdit}
          />
        )}

        {/* Edge-draw preview */}
        {edgePreview && (
          <path
            d={`M${edgePreview.sx},${edgePreview.sy} L${edgePreview.ex},${edgePreview.ey}`}
            fill="none"
            stroke="#60a5fa"
            strokeWidth={2}
            strokeDasharray="6 3"
            pointerEvents="none"
          />
        )}

        {/* Marquee selection rectangle */}
        {marqueeBox && (
          <SelectionRect x1={marqueeBox.x1} y1={marqueeBox.y1} x2={marqueeBox.x2} y2={marqueeBox.y2} />
        )}
      </g>
    </svg>
  );
}

function svg2Rect(svg: SVGSVGElement) {
  const r = svg.getBoundingClientRect();
  return { width: r.width, height: r.height };
}
