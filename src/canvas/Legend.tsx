import type { FlowNode, NodeShape } from '../types';
import { SHAPE_DEFAULTS } from '../types';
import { SHAPE_PATH } from '../shapes/shapePaths';

const SHAPE_LABELS: Record<NodeShape, string> = {
  rectangle:     'Process',
  roundedRect:   'Sub-process',
  diamond:       'Decision',
  ellipse:       'Start / End',
  parallelogram: 'Input / Output',
  hexagon:       'Preparation',
};

interface Props {
  nodes: FlowNode[];
}

export default function Legend({ nodes }: Props) {
  const shapes = [...new Set(nodes.map(n => n.shape))];
  if (shapes.length === 0) return null;

  return (
    <div className="legend">
      <div className="legend-title">Legend</div>
      {shapes.map(shape => {
        const d = SHAPE_DEFAULTS[shape];
        const scale = Math.min(32 / d.width, 20 / d.height);
        const pw = d.width  * scale;
        const ph = d.height * scale;
        const ox = (36 - pw) / 2;
        const oy = (24 - ph) / 2;
        const path = SHAPE_PATH[shape]({ x: ox, y: oy, w: pw, h: ph });

        return (
          <div key={shape} className="legend-row">
            <svg viewBox="0 0 36 24" className="legend-swatch">
              <path d={path} fill={d.fillColor} stroke={d.strokeColor} strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span className="legend-label">{SHAPE_LABELS[shape]}</span>
          </div>
        );
      })}
    </div>
  );
}
