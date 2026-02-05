import { useReducer, useCallback, useRef, useEffect } from 'react';
import type { FlowchartState, FlowNode, FlowEdge } from '../types';
import { reducer, initialState } from './reducer';
import type { Action } from './actions';
import { seedCounters } from './actions';
import { sampleNodes, sampleEdges } from './sampleData';

/* ─── Undo / Redo wrapper ─── */

interface UndoState {
  past:    FlowchartState[];
  present: FlowchartState;
  future:  FlowchartState[];
}

type UndoAction =
  | { type: 'DISPATCH'; action: Action }
  | { type: 'UNDO' }
  | { type: 'REDO' };

// Actions that change only selection — excluded from undo history.
const SELECTION_ONLY: Set<string> = new Set([
  'SELECT_NODES',
  'SELECT_EDGES',
  'CLEAR_SELECTION',
]);

function undoReducer(state: UndoState, ua: UndoAction): UndoState {
  switch (ua.type) {
    case 'DISPATCH': {
      const next = reducer(state.present, ua.action);
      if (SELECTION_ONLY.has(ua.action.type)) {
        // Mutate present without history entry
        return { ...state, present: next };
      }
      return {
        past:    [...state.past, state.present],
        present: next,
        future:  [],               // new action clears redo
      };
    }
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const prev = state.past[state.past.length - 1];
      return {
        past:    state.past.slice(0, -1),
        present: { ...prev, selectedNodeIds: [], selectedEdgeIds: [] },
        future:  [state.present, ...state.future],
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past:    [...state.past, state.present],
        present: { ...next, selectedNodeIds: [], selectedEdgeIds: [] },
        future:  state.future.slice(1),
      };
    }
  }
}

const STORAGE_KEY = 'flowchart-state';

function loadInitial(): UndoState {
  let nodes = sampleNodes;
  let edges = sampleEdges;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data.nodes) && Array.isArray(data.edges)) {
        // Deduplicate by ID — earlier collisions may have left duplicates in storage
        nodes = [...new Map<string, FlowNode>(data.nodes.map((n: any) => [n.id, n])).values()];
        edges = [...new Map<string, FlowEdge>(data.edges.map((e: any) => [e.id, e])).values()];
        // Drop orphan edges whose source or target no longer exists
        const nodeIds = new Set(nodes.map((n: any) => n.id));
        edges = edges.filter((e: any) => nodeIds.has(e.sourceId) && nodeIds.has(e.targetId));
      }
    }
  } catch {}
  seedCounters(nodes, edges);
  return {
    past:    [],
    present: { ...initialState, nodes, edges },
    future:  [],
  };
}

export function useFlowchart() {
  const [us, udispatch] = useReducer(undoReducer, undefined, loadInitial);

  const dispatch = useCallback((a: Action) => udispatch({ type: 'DISPATCH', action: a }), []);
  const undo     = useCallback(() => udispatch({ type: 'UNDO' }),  []);
  const redo     = useCallback(() => udispatch({ type: 'REDO' }),  []);

  // ── Keyboard shortcuts (global) ──
  // We store dispatch/undo/redo in refs so the effect closure never stales.
  const dispatchRef = useRef(dispatch);
  const undoRef     = useRef(undo);
  const redoRef     = useRef(redo);
  dispatchRef.current = dispatch;
  undoRef.current     = undo;
  redoRef.current     = redo;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoRef.current();
        else            undoRef.current();
        return;
      }

      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redoRef.current();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.defaultPrevented) {
        // Handled by Canvas to avoid deleting while typing in an input
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── Persist to localStorage whenever the graph changes ──
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        nodes: us.present.nodes,
        edges: us.present.edges,
      }));
    } catch {}
  }, [us.present.nodes, us.present.edges]);

  return {
    state:    us.present,
    dispatch,
    undo,
    redo,
    canUndo:  us.past.length > 0,
    canRedo:  us.future.length > 0,
  };
}
