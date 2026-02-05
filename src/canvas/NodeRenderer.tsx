import type { FlowNode, PortSide } from '../types';
import { SHAPE_PATH, nodeBounds, portPosition } from '../shapes/shapePaths';

export type ResizeCorner = 'tl' | 'tr' | 'bl' | 'br';

interface Props {
  node: FlowNode;
  isSelected: boolean;
  isHovered: boolean;
  /** Called when user starts dragging from a connection port. */
  onPortDrag: (nodeId: string, port: PortSide, e: React.MouseEvent<SVGCircleElement>) => void;
  /** Called when user starts dragging a resize corner handle. */
  onResizeDrag: (nodeId: string, corner: ResizeCorner, e: React.MouseEvent<SVGCircleElement>) => void;
  /** Double-click on node body → start inline edit */
  onNodeDoubleClick: (node: FlowNode, e: React.MouseEvent<SVGGElement>) => void;
  onMouseEnter: (id: string) => void;
  onMouseLeave: () => void;
}

const PORTS: PortSide[] = ['top', 'right', 'bottom', 'left'];

const RESIZE_CORNERS: { corner: ResizeCorner; cursor: string }[] = [
  { corner: 'tl', cursor: 'nwse-resize' },
  { corner: 'tr', cursor: 'nesw-resize' },
  { corner: 'bl', cursor: 'nesw-resize' },
  { corner: 'br', cursor: 'nwse-resize' },
];

export default function NodeRenderer({
  node, isSelected, isHovered,
  onPortDrag, onResizeDrag, onNodeDoubleClick, onMouseEnter, onMouseLeave,
}: Props) {
  const b    = nodeBounds(node);
  const path = SHAPE_PATH[node.shape](b);

  // Multi-line label layout
  const lines  = node.label.split('\n');
  const lineH  = 18;
  const labelCX = node.x + node.width  / 2;
  const labelCY = node.y + node.height / 2;
  const labelStartY = labelCY - (lines.length - 1) * lineH / 2;

  return (
    <g
      onMouseEnter={() => onMouseEnter(node.id)}
      onMouseLeave={onMouseLeave}
      onDoubleClick={e => { e.stopPropagation(); onNodeDoubleClick(node, e); }}
      style={{ cursor: 'grab' }}
    >
      {/* Selection highlight — dashed blue outline around bounding box */}
      {isSelected && (
        <rect
          x={node.x - 5}   y={node.y - 5}
          width={node.width + 10}  height={node.height + 10}
          fill="none"
          stroke="#60a5fa"
          strokeWidth={2}
          strokeDasharray="6 3"
          rx={6}
          pointerEvents="none"
        />
      )}

      {/* Resize corner handles */}
      {isSelected && RESIZE_CORNERS.map(({ corner, cursor }) => {
        const cx = (corner === 'tl' || corner === 'bl') ? node.x : node.x + node.width;
        const cy = (corner === 'tl' || corner === 'tr') ? node.y : node.y + node.height;
        return (
          <circle
            key={corner}
            cx={cx} cy={cy} r={5}
            fill={node.strokeColor}
            stroke="#fff"
            strokeWidth={2}
            style={{ cursor }}
            onMouseDown={e => {
              e.stopPropagation();
              onResizeDrag(node.id, corner, e);
            }}
          />
        );
      })}

      {/* Shape fill + stroke */}
      <path
        d={path}
        fill={node.fillColor}
        stroke={node.strokeColor}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />

      {/* Label text — multi-line via tspans */}
      <text
        textAnchor="middle"
        fill={node.textColor}
        fontSize={14}
        fontWeight="600"
        pointerEvents="none"
        style={{ userSelect: 'none' }}
      >
        {lines.map((line, i) => (
          <tspan key={i} x={labelCX} y={labelStartY + i * lineH} dominantBaseline="central">
            {line}
          </tspan>
        ))}
      </text>

      {/* Connection ports — visible only on hover */}
      {isHovered && PORTS.map(side => {
        const pos = portPosition(b, side);
        return (
          <circle
            key={side}
            cx={pos.x}
            cy={pos.y}
            r={6}
            fill="#60a5fa"
            stroke="#fff"
            strokeWidth={2}
            style={{ cursor: 'crosshair' }}
            onMouseDown={e => {
              e.stopPropagation();   // prevent node-drag
              onPortDrag(node.id, side, e);
            }}
          />
        );
      })}
    </g>
  );
}
