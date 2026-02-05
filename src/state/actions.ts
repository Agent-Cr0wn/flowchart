import type { FlowNode, FlowEdge, PortSide } from '../types';
import { DEFAULT_EDGE } from '../types';

export type Action =
  | { type: 'ADD_NODE';          payload: FlowNode }
  | { type: 'MOVE_NODES';       payload: { ids: string[]; dx: number; dy: number } }
  | { type: 'UPDATE_NODE';      payload: Partial<FlowNode> & { id: string } }
  | { type: 'DELETE_NODES';     payload: { ids: string[] } }
  | { type: 'ADD_EDGE';         payload: FlowEdge }
  | { type: 'UPDATE_EDGE';      payload: Partial<FlowEdge> & { id: string } }
  | { type: 'DELETE_EDGES';     payload: { ids: string[] } }
  | { type: 'SELECT_NODES';    payload: { ids: string[]; additive: boolean } }
  | { type: 'SELECT_EDGES';    payload: { ids: string[]; additive: boolean } }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'APPLY_LAYOUT';    payload: { nodes: FlowNode[] } }
  | { type: 'LOAD_FLOWCHART';  payload: { nodes: FlowNode[]; edges: FlowEdge[] } }
  | { type: 'PASTE';           payload: { nodes: FlowNode[]; edges: FlowEdge[] } };

/* ─── Convenience creators ─── */

let _nodeCounter = 100;
let _edgeCounter = 100;

export function nextNodeId(): string  { return `n${++_nodeCounter}`; }
export function nextEdgeId(): string  { return `e${++_edgeCounter}`; }

/** Advance counters so they won't collide with any IDs already in the graph. */
export function seedCounters(nodes: FlowNode[], edges: FlowEdge[]) {
  nodes.forEach(n => {
    const num = parseInt(n.id.replace(/\D/g, ''), 10);
    if (num >= _nodeCounter) _nodeCounter = num;
  });
  edges.forEach(e => {
    const num = parseInt(e.id.replace(/\D/g, ''), 10);
    if (num >= _edgeCounter) _edgeCounter = num;
  });
}

export function addNode(node: FlowNode): Action {
  return { type: 'ADD_NODE', payload: node };
}

export function moveNodes(ids: string[], dx: number, dy: number): Action {
  return { type: 'MOVE_NODES', payload: { ids, dx, dy } };
}

export function updateNode(id: string, updates: Partial<FlowNode>): Action {
  return { type: 'UPDATE_NODE', payload: { id, ...updates } };
}

export function deleteNodes(ids: string[]): Action {
  return { type: 'DELETE_NODES', payload: { ids } };
}

export function addEdge(
  sourceId: string, sourcePort: PortSide,
  targetId: string, targetPort: PortSide
): Action {
  const edge: FlowEdge = {
    id: nextEdgeId(),
    sourceId,
    sourcePort,
    targetId,
    targetPort,
    ...DEFAULT_EDGE,
  };
  return { type: 'ADD_EDGE', payload: edge };
}

export function updateEdge(id: string, updates: Partial<FlowEdge>): Action {
  return { type: 'UPDATE_EDGE', payload: { id, ...updates } };
}

export function deleteEdges(ids: string[]): Action {
  return { type: 'DELETE_EDGES', payload: { ids } };
}

export function selectNodes(ids: string[], additive = false): Action {
  return { type: 'SELECT_NODES', payload: { ids, additive } };
}

export function selectEdges(ids: string[], additive = false): Action {
  return { type: 'SELECT_EDGES', payload: { ids, additive } };
}

export function clearSelection(): Action {
  return { type: 'CLEAR_SELECTION' };
}

export function applyLayout(nodes: FlowNode[]): Action {
  return { type: 'APPLY_LAYOUT', payload: { nodes } };
}

export function loadFlowchart(nodes: FlowNode[], edges: FlowEdge[]): Action {
  return { type: 'LOAD_FLOWCHART', payload: { nodes, edges } };
}
