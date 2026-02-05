import type { FlowNode, FlowEdge } from '../types';
import { nodeBounds, portPosition } from '../shapes/shapePaths';
import { curvedControlPoints, orthogonalSegments } from '../utils/hitTest';
import { markerUrl } from './MarkerDefs';

interface Props {
  edge: FlowEdge;
  source: FlowNode;
  target: FlowNode;
  isSelected: boolean;
  /** Perpendicular offset for parallel edges from the same port */
  offset: number;
  onEdgeClick: (e: FlowEdge, ev: React.MouseEvent<SVGGElement>) => void;
}

export default function EdgeRenderer({
  edge, source, target, isSelected, offset, onEdgeClick,
}: Props) {
  const sb = nodeBounds(source);
  const tb = nodeBounds(target);
  const p0 = portPosition(sb, edge.sourcePort);
  const p3 = portPosition(tb, edge.targetPort);

  const { d, labelPoint } = buildPath(p0, p3, edge, offset);

  const strokeColor = isSelected ? '#60a5fa' : edge.color;
  const dash =
    edge.lineStyle === 'dashed' ? '8 4' :
    edge.lineStyle === 'dotted' ? '3 3' :
    undefined;

  return (
    <g
      onClick={ev => onEdgeClick(edge, ev)}
      style={{ cursor: 'pointer' }}
    >
      {/* Fat invisible hit-area path */}
      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />

      {/* Visible edge */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={edge.strokeWidth}
        strokeDasharray={dash}
        strokeLinecap="round"
        markerStart={markerUrl(edge.startArrow, strokeColor, false)}
        markerEnd={markerUrl(edge.endArrow, strokeColor, true)}
      />

      {/* Label */}
      {edge.label && labelPoint && (() => {
        const lines = edge.label.split('\n');
        const lineH = 14;
        const fontSize = 11;
        const charWidth = fontSize * 0.6; // Approximate character width

        // Find the longest line for width calculation
        const maxLineLength = Math.max(...lines.map(l => l.length));
        const labelWidth = maxLineLength * charWidth + 12;
        const labelHeight = lines.length * lineH + 8;

        const labelStartY = labelPoint.y - (lines.length - 1) * lineH / 2;

        return (
          <>
            {/* Background pill for readability */}
            <rect
              x={labelPoint.x - labelWidth / 2}
              y={labelPoint.y - labelHeight / 2}
              width={labelWidth}
              height={labelHeight}
              rx={4}
              fill="rgba(18,18,31,0.8)"
              stroke={strokeColor}
              strokeWidth={0.8}
              pointerEvents="none"
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={strokeColor}
              fontSize={fontSize}
              fontWeight="600"
              pointerEvents="none"
              style={{ userSelect: 'none' }}
            >
              {lines.map((line, i) => (
                <tspan key={i} x={labelPoint.x} y={labelStartY + i * lineH}>
                  {line}
                </tspan>
              ))}
            </text>
          </>
        );
      })()}
    </g>
  );
}

/* ─── Path builder ─── */
function buildPath(
  p0: { x: number; y: number },
  p3: { x: number; y: number },
  edge: FlowEdge,
  offset: number,
): { d: string; labelPoint: { x: number; y: number } | null } {
  if (edge.routing === 'straight') {
    return {
      d: `M${p0.x},${p0.y} L${p3.x},${p3.y}`,
      labelPoint: { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 },
    };
  }

  if (edge.routing === 'curved') {
    const { cp1, cp2 } = curvedControlPoints(p0, p3, edge.sourcePort, edge.targetPort);
    // Midpoint of cubic bezier at t=0.5
    const lx = (p0.x + 3*cp1.x + 3*cp2.x + p3.x) / 8;
    const ly = (p0.y + 3*cp1.y + 3*cp2.y + p3.y) / 8;
    return {
      d: `M${p0.x},${p0.y} C${cp1.x},${cp1.y} ${cp2.x},${cp2.y} ${p3.x},${p3.y}`,
      labelPoint: { x: lx, y: ly },
    };
  }

  // Orthogonal
  const segs = orthogonalSegments(p0, p3, edge.sourcePort, edge.targetPort);
  // Apply offset to the first segment perpendicular to exit direction
  if (offset !== 0) {
    const isHExit = edge.sourcePort === 'left' || edge.sourcePort === 'right';
    if (isHExit && segs.length >= 2) {
      // Shift the first horizontal run vertically
      segs[0] = { ...segs[0], y: segs[0].y + offset };
      segs[1] = { ...segs[1], y: segs[1].y + offset };
    } else if (!isHExit && segs.length >= 2) {
      // Shift the first vertical run horizontally
      segs[0] = { ...segs[0], x: segs[0].x + offset };
      segs[1] = { ...segs[1], x: segs[1].x + offset };
    }
  }

  const d = segs.map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`)).join(' ');
  // Label at midpoint of the path
  const mid = segs[Math.floor(segs.length / 2)];
  const prev = segs[Math.floor(segs.length / 2) - 1] || mid;
  const labelPoint = { x: (mid.x + prev.x) / 2, y: (mid.y + prev.y) / 2 };

  return { d, labelPoint };
}
