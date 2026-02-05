import { useState, useRef, useEffect } from 'react';
import { exportSVG, exportPNG, exportPDF, saveJSON, loadJSON } from '../export/exportUtils';
import { hierarchicalLayout } from '../layout/hierarchicalLayout';
import type { FlowNode, FlowEdge } from '../types';
import type { Action } from '../state/actions';
import { seedCounters } from '../state/actions';

interface Props {
  nodes:   FlowNode[];
  edges:   FlowEdge[];
  dispatch: (a: Action) => void;
  undo:     () => void;
  redo:     () => void;
  canUndo:  boolean;
  canRedo:  boolean;
  showLegend:     boolean;
  onToggleLegend: () => void;
}

export default function Toolbar({ nodes, edges, dispatch, undo, redo, canUndo, canRedo, showLegend, onToggleLegend }: Props) {
  const [exportOpen, setExportOpen] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const close = () => { setExportOpen(false); setLayoutOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  /* ─── Handlers ─── */
  const handleNew = () => {
    if (confirm('Clear the canvas? This cannot be undone.')) {
      dispatch({ type: 'LOAD_FLOWCHART', payload: { nodes: [], edges: [] } });
    }
  };

  const handleOpen = () => fileInputRef.current?.click();

  const handleFileLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await loadJSON(file);
    if (result) {
      seedCounters(result.nodes, result.edges);
      dispatch({ type: 'LOAD_FLOWCHART', payload: result });
    }
    // Reset input so the same file can be re-opened
    e.target.value = '';
  };

  const handleSave = () => saveJSON(nodes, edges);

  const doLayout = (dir: 'top-down' | 'left-right') => {
    const laid = hierarchicalLayout(nodes, edges, dir);
    dispatch({ type: 'APPLY_LAYOUT', payload: { nodes: laid } });
    setLayoutOpen(false);
    // Trigger a fit-to-view after layout
    setTimeout(() => {
      const svg = document.querySelector('#flowchart-svg') as any;
      svg?.__flowFit?.();
    }, 40);
  };

  const zoomIn  = () => { const svg = document.querySelector('#flowchart-svg') as any; svg?.__flowSetZoom?.(getCurrentZoom() * 1.2); };
  const zoomOut = () => { const svg = document.querySelector('#flowchart-svg') as any; svg?.__flowSetZoom?.(getCurrentZoom() / 1.2); };
  const fitView = () => { const svg = document.querySelector('#flowchart-svg') as any; svg?.__flowFit?.(); };

  return (
    <div className="toolbar toolbar-row">
      {/* File group */}
      <div className="toolbar-group">
        <button className="btn" onClick={handleNew} title="New flowchart">
          <Svg><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></Svg>
          New
        </button>
        <button className="btn" onClick={handleOpen} title="Open JSON">
          <Svg><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></Svg>
          Open
        </button>
        <button className="btn" onClick={handleSave} title="Save as JSON">
          <Svg><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13"/><polyline points="7 3 7 8 15 8"/></Svg>
          Save
        </button>
        <input ref={fileInputRef} type="file" accept=".json" className="hidden-input" onChange={handleFileLoad} />
      </div>

      <div className="toolbar-sep" />

      {/* Export group */}
      <div className="toolbar-group dropdown-wrap">
        <button className="btn accent" onClick={e => { e.stopPropagation(); setExportOpen(!exportOpen); setLayoutOpen(false); }}>
          <Svg><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></Svg>
          Export
        </button>
        {exportOpen && (
          <div className="dropdown-menu" onMouseDown={e => e.stopPropagation()}>
            <button onClick={() => { exportSVG(nodes); setExportOpen(false); }}>SVG (vector)</button>
            <button onClick={() => { exportPNG(nodes); setExportOpen(false); }}>PNG (2× retina)</button>
            <button onClick={() => { exportPDF(nodes); setExportOpen(false); }}>PDF</button>
          </div>
        )}
      </div>

      <div className="toolbar-sep" />

      {/* Layout group */}
      <div className="toolbar-group dropdown-wrap">
        <button className="btn" onClick={e => { e.stopPropagation(); setLayoutOpen(!layoutOpen); setExportOpen(false); }}>
          <Svg><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><line x1="6.5" y1="10" x2="6.5" y2="14"/><line x1="17.5" y1="10" x2="6.5" y2="14"/></Svg>
          Layout
        </button>
        {layoutOpen && (
          <div className="dropdown-menu" onMouseDown={e => e.stopPropagation()}>
            <button onClick={() => doLayout('top-down')}>Top → Bottom</button>
            <button onClick={() => doLayout('left-right')}>Left → Right</button>
          </div>
        )}
      </div>

      <div className="toolbar-sep" />

      {/* Legend toggle */}
      <div className="toolbar-group">
        <button className={`btn${showLegend ? ' active' : ''}`} onClick={onToggleLegend} title="Toggle legend">
          <Svg><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="14" y2="12"/><line x1="7" y1="16" x2="11" y2="16"/></Svg>
          Legend
        </button>
      </div>

      <div className="toolbar-sep" />

      {/* Undo / Redo */}
      <div className="toolbar-group">
        <button className="btn btn-icon" disabled={!canUndo} onClick={undo} title="Undo (Ctrl Z)">
          <Svg><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></Svg>
        </button>
        <button className="btn btn-icon" disabled={!canRedo} onClick={redo} title="Redo (Ctrl Shift Z)">
          <Svg><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></Svg>
        </button>
      </div>

      <div className="toolbar-sep" />

      {/* Zoom */}
      <div className="toolbar-group">
        <button className="btn btn-icon" onClick={zoomOut} title="Zoom out">
          <Svg><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></Svg>
        </button>
        <button className="btn" onClick={fitView} title="Fit to view" style={{ minWidth: 48, justifyContent: 'center' }}>
          Fit
        </button>
        <button className="btn btn-icon" onClick={zoomIn} title="Zoom in">
          <Svg><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></Svg>
        </button>
      </div>
    </div>
  );
}

/* ─── Icon SVG wrapper ─── */
function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function getCurrentZoom(): number {
  const svg = document.querySelector('#flowchart-svg') as any;
  return svg?.__flowZoom?.() ?? 1;
}
