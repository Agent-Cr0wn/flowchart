/**
 * Generates one <marker> per unique (arrowType, color) pair found across all edges.
 * SVG markers can't inherit fill from the referencing <path>, so each color
 * needs its own marker definition.
 */
import type { FlowEdge, ArrowType } from '../types';

interface MarkerKey {
  type: ArrowType;
  color: string;
  end: boolean; // true = markerEnd, false = markerStart
}

function markerId(type: ArrowType, color: string, end: boolean): string {
  // # is valid in SVG ids; replace for safety in url() references
  const c = color.replace(/^#/, '');
  return `mk-${type}-${end ? 'end' : 'start'}-${c}`;
}

export function markerUrl(type: ArrowType, color: string, end: boolean): string {
  if (type === 'none') return '';
  return `url(#${markerId(type, color, end)})`;
}

export default function MarkerDefs({ edges }: { edges: FlowEdge[] }) {
  // Collect unique keys
  const seen = new Set<string>();
  const keys: MarkerKey[] = [];

  const add = (type: ArrowType, color: string, end: boolean) => {
    if (type === 'none') return;
    const id = markerId(type, color, end);
    if (seen.has(id)) return;
    seen.add(id);
    keys.push({ type, color, end });
  };

  for (const e of edges) {
    add(e.endArrow,   e.color, true);
    add(e.startArrow, e.color, false);
  }
  // Always include a default grey classic arrow
  add('classic', '#94a3b8', true);

  return (
    <defs>
      {keys.map(k => (
        <Marker key={markerId(k.type, k.color, k.end)} {...k} />
      ))}
    </defs>
  );
}

function Marker({ type, color, end }: MarkerKey) {
  const id = markerId(type, color, end);

  // markerEnd arrows point in the direction of the path (refX at tip).
  // markerStart arrows point backwards (refX at tip on the other side).
  switch (type) {
    case 'classic':
      return (
        <marker id={id} viewBox="0 0 10 10" refX={end ? 9 : 1} refY="5"
                markerWidth="6" markerHeight="6" orient="auto">
          <path d={end ? 'M0,1 L9,5 L0,9 Z' : 'M10,1 L1,5 L10,9 Z'} fill={color} />
        </marker>
      );
    case 'open':
      return (
        <marker id={id} viewBox="0 0 10 10" refX={end ? 9 : 1} refY="5"
                markerWidth="7" markerHeight="7" orient="auto">
          <path d={end ? 'M1,1 L9,5 L1,9' : 'M9,1 L1,5 L9,9'}
                fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </marker>
      );
    case 'block':
      return (
        <marker id={id} viewBox="0 0 10 10" refX={end ? 8 : 2} refY="5"
                markerWidth="6" markerHeight="6" orient="auto">
          <path d={end ? 'M0,0 L8,5 L0,10 Z' : 'M10,0 L2,5 L10,10 Z'} fill={color} />
        </marker>
      );
    default:
      return null;
  }
}
