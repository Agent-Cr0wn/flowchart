import type { NodeShape } from '../types';
import { SHAPE_DEFAULTS } from '../types';
import { SHAPE_PATH } from '../shapes/shapePaths';
import { nextNodeId } from '../state/actions';
import type { Action } from '../state/actions';

interface Props {
  viewCenterRef: React.MutableRefObject<{ x: number; y: number }>;
  dispatch: (a: Action) => void;
}

const PALETTE: { shape: NodeShape; label: string }[] = [
  { shape: 'rectangle',     label: 'Process' },
  { shape: 'roundedRect',   label: 'Sub-proc' },
  { shape: 'diamond',       label: 'Decision' },
  { shape: 'ellipse',       label: 'Start/End' },
  { shape: 'parallelogram', label: 'I / O' },
  { shape: 'hexagon',       label: 'Prepare' },
];

export default function ShapePalette({ viewCenterRef, dispatch }: Props) {
  const addShape = (shape: NodeShape) => {
    const d = SHAPE_DEFAULTS[shape];
    const center = viewCenterRef.current;
    dispatch({
      type: 'ADD_NODE',
      payload: {
        id:          nextNodeId(),
        shape,
        label:       shape.charAt(0).toUpperCase() + shape.slice(1),
        x:           center.x - d.width  / 2,
        y:           center.y - d.height / 2,
        width:       d.width,
        height:      d.height,
        fillColor:   d.fillColor,
        strokeColor: d.strokeColor,
        textColor:   '#ffffff',
      },
    });
  };

  return (
    <div className="sidebar sidebar-left">
      <div className="sidebar-section">
        <div className="sidebar-section-title">Shapes</div>
        <div className="shape-grid">
          {PALETTE.map(({ shape, label }) => {
            const d  = SHAPE_DEFAULTS[shape];
            const fn = SHAPE_PATH[shape];
            // Render a small preview: scale shape into a 34×24 box
            const scaleX = 30 / d.width;
            const scaleY = 20 / d.height;
            const scale  = Math.min(scaleX, scaleY);
            const pw     = d.width  * scale;
            const ph     = d.height * scale;
            const ox     = (34 - pw) / 2;
            const oy     = (24 - ph) / 2;
            const previewPath = fn({ x: ox, y: oy, w: pw, h: ph });

            return (
              <button key={shape} className="shape-card" onClick={() => addShape(shape)} title={label}>
                <svg viewBox="0 0 34 24">
                  <path d={previewPath} fill={d.fillColor} stroke={d.strokeColor} strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
              </button>
            );
          })}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Tips</div>
        <p style={{ fontSize: 11, color: 'var(--text-dim)', lineHeight: 1.5, paddingLeft: 2 }}>
          Click a shape to place it.<br />
          Drag blue dots to connect.<br />
          Double-click to edit labels.<br />
          Scroll to zoom · Space+drag to pan.
        </p>
      </div>
    </div>
  );
}
