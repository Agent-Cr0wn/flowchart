import { useRef, useState } from 'react';
import { useFlowchart } from './state/useFlowchart';
import Toolbar from './ui/Toolbar';
import ShapePalette from './ui/ShapePalette';
import PropertiesPanel from './ui/PropertiesPanel';
import SVGCanvas from './canvas/SVGCanvas';
import Legend from './canvas/Legend';

export default function App() {
  const { state, dispatch, undo, redo, canUndo, canRedo } = useFlowchart();
  const viewCenterRef = useRef({ x: 200, y: 200 });
  const [showLegend, setShowLegend] = useState(false);

  return (
    <div className="app">
      <Toolbar
        nodes={state.nodes}
        edges={state.edges}
        dispatch={dispatch}
        undo={undo}
        redo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        showLegend={showLegend}
        onToggleLegend={() => setShowLegend(v => !v)}
      />

      <ShapePalette viewCenterRef={viewCenterRef} dispatch={dispatch} />

      <div className="canvas-wrap">
        <SVGCanvas
          state={state}
          dispatch={dispatch}
          undo={undo}
          redo={redo}
          canUndo={canUndo}
          canRedo={canRedo}
          viewCenterRef={viewCenterRef}
        />
        {showLegend && <Legend nodes={state.nodes} />}
      </div>

      <PropertiesPanel
        nodes={state.nodes}
        edges={state.edges}
        selectedNodeIds={state.selectedNodeIds}
        selectedEdgeIds={state.selectedEdgeIds}
        dispatch={dispatch}
      />
    </div>
  );
}
