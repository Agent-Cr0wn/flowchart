/**
 * Pure geometry: given a bounding box, return an SVG <path d="..."> string.
 * All coordinates are in canvas (user) space.
 */

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ─── Rectangle ─── */
export function rectanglePath({ x, y, w, h }: Bounds): string {
  return `M${x},${y} H${x+w} V${y+h} H${x} Z`;
}

/* ─── Rounded Rectangle ─── */
export function roundedRectPath({ x, y, w, h }: Bounds, r = 12): string {
  const rx = Math.min(r, w / 2, h / 2);
  return [
    `M${x + rx},${y}`,
    `H${x + w - rx}`,
    `A${rx},${rx} 0 0 1 ${x + w},${y + rx}`,
    `V${y + h - rx}`,
    `A${rx},${rx} 0 0 1 ${x + w - rx},${y + h}`,
    `H${x + rx}`,
    `A${rx},${rx} 0 0 1 ${x},${y + h - rx}`,
    `V${y + rx}`,
    `A${rx},${rx} 0 0 1 ${x + rx},${y}`,
    'Z',
  ].join(' ');
}

/* ─── Diamond ─── */
export function diamondPath({ x, y, w, h }: Bounds): string {
  const cx = x + w / 2, cy = y + h / 2;
  return `M${cx},${y} L${x+w},${cy} L${cx},${y+h} L${x},${cy} Z`;
}

/* ─── Ellipse ─── */
export function ellipsePath({ x, y, w, h }: Bounds): string {
  const cx = x + w / 2, cy = y + h / 2;
  const rx = w / 2,     ry = h / 2;
  // Two arcs that together form the full ellipse
  return `M${cx - rx},${cy} A${rx},${ry} 0 1,0 ${cx + rx},${cy} A${rx},${ry} 0 1,0 ${cx - rx},${cy} Z`;
}

/* ─── Parallelogram ─── */
export function parallelogramPath({ x, y, w, h }: Bounds, skew = 18): string {
  return `M${x + skew},${y} L${x + w},${y} L${x + w - skew},${y + h} L${x},${y + h} Z`;
}

/* ─── Hexagon ─── */
export function hexagonPath({ x, y, w, h }: Bounds): string {
  const cx = x + w / 2, cy = y + h / 2;
  const rx = w / 2,     ry = h / 2;
  // Flat-top hexagon: 6 vertices
  const pts = [
    [x + w * 0.25, y],
    [x + w * 0.75, y],
    [x + w,        cy],
    [x + w * 0.75, y + h],
    [x + w * 0.25, y + h],
    [x,            cy],
  ];
  return 'M' + pts.map(p => p.join(',')).join(' L') + ' Z';
}

/* ─── Dispatch table ─── */
import type { NodeShape } from '../types';

export const SHAPE_PATH: Record<NodeShape, (b: Bounds) => string> = {
  rectangle:     rectanglePath,
  roundedRect:   roundedRectPath,
  diamond:       diamondPath,
  ellipse:       ellipsePath,
  parallelogram: parallelogramPath,
  hexagon:       hexagonPath,
};

/* ─── Port positions (center of each bounding-box edge) ─── */
import type { PortSide } from '../types';

export function portPosition(b: Bounds, side: PortSide): { x: number; y: number } {
  switch (side) {
    case 'top':    return { x: b.x + b.w / 2, y: b.y };
    case 'bottom': return { x: b.x + b.w / 2, y: b.y + b.h };
    case 'left':   return { x: b.x,            y: b.y + b.h / 2 };
    case 'right':  return { x: b.x + b.w,      y: b.y + b.h / 2 };
  }
}

export function nodeBounds(n: { x: number; y: number; width: number; height: number }): Bounds {
  return { x: n.x, y: n.y, w: n.width, h: n.height };
}
