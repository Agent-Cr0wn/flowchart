import type { FlowchartState } from '../types';
import type { Action } from './actions';
import { autoResizeNode } from '../utils/textMeasure';

export const initialState: FlowchartState = {
  nodes: [],
  edges: [],
  selectedNodeIds: [],
  selectedEdgeIds: [],
};

export function reducer(state: FlowchartState, action: Action): FlowchartState {
  switch (action.type) {

    /* ─── Nodes ─── */
    case 'ADD_NODE':
      return {
        ...state,
        nodes: [...state.nodes, action.payload],
        selectedNodeIds: [action.payload.id],
        selectedEdgeIds: [],
      };

    case 'MOVE_NODES': {
      const { ids, dx, dy } = action.payload;
      const idSet = new Set(ids);
      return {
        ...state,
        nodes: state.nodes.map(n =>
          idSet.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n
        ),
      };
    }

    case 'UPDATE_NODE': {
      const { id, ...updates } = action.payload;
      return {
        ...state,
        nodes: state.nodes.map(n => {
          if (n.id === id) {
            const updated = { ...n, ...updates };
            // Auto-resize if label changed
            if ('label' in updates && updates.label !== n.label) {
              const sizeUpdates = autoResizeNode(updated);
              return { ...updated, ...sizeUpdates };
            }
            return updated;
          }
          return n;
        }),
      };
    }

    case 'DELETE_NODES': {
      const del = new Set(action.payload.ids);
      return {
        ...state,
        nodes:             state.nodes.filter(n => !del.has(n.id)),
        edges:             state.edges.filter(e => !del.has(e.sourceId) && !del.has(e.targetId)),
        selectedNodeIds:   state.selectedNodeIds.filter(id => !del.has(id)),
        selectedEdgeIds:   state.selectedEdgeIds,
      };
    }

    /* ─── Edges ─── */
    case 'ADD_EDGE': {
      const e = action.payload;
      // Guard: no self-loops, no duplicates
      if (e.sourceId === e.targetId) return state;
      const dup = state.edges.some(
        x => x.sourceId === e.sourceId && x.targetId === e.targetId
      );
      if (dup) return state;
      return {
        ...state,
        edges:             [...state.edges, e],
        selectedEdgeIds:   [e.id],
        selectedNodeIds:   [],
      };
    }

    case 'UPDATE_EDGE':
      return {
        ...state,
        edges: state.edges.map(e =>
          e.id === action.payload.id ? { ...e, ...action.payload } : e
        ),
      };

    case 'DELETE_EDGES': {
      const del = new Set(action.payload.ids);
      return {
        ...state,
        edges:           state.edges.filter(e => !del.has(e.id)),
        selectedEdgeIds: state.selectedEdgeIds.filter(id => !del.has(id)),
      };
    }

    /* ─── Selection ─── */
    case 'SELECT_NODES': {
      const { ids, additive } = action.payload;
      if (!additive) {
        return { ...state, selectedNodeIds: ids, selectedEdgeIds: [] };
      }
      // Toggle each id
      const current = new Set(state.selectedNodeIds);
      ids.forEach(id => {
        if (current.has(id)) current.delete(id);
        else current.add(id);
      });
      return { ...state, selectedNodeIds: [...current] };
    }

    case 'SELECT_EDGES': {
      const { ids, additive } = action.payload;
      if (!additive) {
        return { ...state, selectedEdgeIds: ids, selectedNodeIds: [] };
      }
      const current = new Set(state.selectedEdgeIds);
      ids.forEach(id => {
        if (current.has(id)) current.delete(id);
        else current.add(id);
      });
      return { ...state, selectedEdgeIds: [...current] };
    }

    case 'CLEAR_SELECTION':
      return { ...state, selectedNodeIds: [], selectedEdgeIds: [] };

    /* ─── Bulk ─── */
    case 'APPLY_LAYOUT':
      return { ...state, nodes: action.payload.nodes };

    case 'LOAD_FLOWCHART':
      return {
        nodes:           action.payload.nodes,
        edges:           action.payload.edges,
        selectedNodeIds: [],
        selectedEdgeIds: [],
      };

    case 'PASTE':
      return {
        ...state,
        nodes:           [...state.nodes, ...action.payload.nodes],
        edges:           [...state.edges, ...action.payload.edges],
        selectedNodeIds: action.payload.nodes.map(n => n.id),
        selectedEdgeIds: [],
      };

    default:
      return state;
  }
}
