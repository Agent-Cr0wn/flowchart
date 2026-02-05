import type { FlowNode, FlowEdge } from '../types';
import { nodeBounds, portPosition } from '../shapes/shapePaths';

/* ─── Point-in-node (bounding-box AABB) ─── */
export function hitNode(nodes: FlowNode[], px: number, py: number): FlowNode | null {
  // Iterate in reverse so topmost (last-rendered) node wins
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (px >= n.x && px <= n.x + n.width && py >= n.y && py <= n.y + n.height) {
      return n;
    }
  }
  return null;
}

/* ─── Point-near-port ─── */
export function hitPort(
  n: FlowNode,
  px: number, py: number,
  radius = 7,
): 'top' | 'right' | 'bottom' | 'left' | null {
  const ports = [
    { side: 'top'    as const, x: n.x + n.width / 2,  y: n.y },
    { side: 'bottom' as const, x: n.x + n.width / 2,  y: n.y + n.height },
    { side: 'left'   as const, x: n.x,                 y: n.y + n.height / 2 },
    { side: 'right'  as const, x: n.x + n.width,       y: n.y + n.height / 2 },
  ];
  for (const p of ports) {
    if (Math.hypot(px - p.x, py - p.y) <= radius) return p.side;
  }
  return null;
}

/* ─── Closest port on a node to a point ─── */
export function closestPort(n: FlowNode, px: number, py: number): 'top' | 'right' | 'bottom' | 'left' {
  const ports = [
    { side: 'top'    as const, x: n.x + n.width / 2,  y: n.y },
    { side: 'bottom' as const, x: n.x + n.width / 2,  y: n.y + n.height },
    { side: 'left'   as const, x: n.x,                 y: n.y + n.height / 2 },
    { side: 'right'  as const, x: n.x + n.width,       y: n.y + n.height / 2 },
  ];
  let best = ports[0];
  let bestDist = Infinity;
  for (const p of ports) {
    const d = Math.hypot(px - p.x, py - p.y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best.side;
}

/* ─── Point-on-edge (approximate) ─── */
// Returns the first edge whose rendered path passes within `radius` of (px, py).
// For efficiency we only test the bounding box of the two endpoints first.
export function hitEdge(
  edges: FlowEdge[],
  nodeMap: Map<string, FlowNode>,
  px: number,
  py: number,
  radius = 6,
): FlowEdge | null {
  for (let i = edges.length - 1; i >= 0; i--) {
    const e = edges[i];
    const src = nodeMap.get(e.sourceId);
    const tgt = nodeMap.get(e.targetId);
    if (!src || !tgt) continue;

    // Quick bounding-box check (expanded by radius)
    const minX = Math.min(src.x, tgt.x) - radius * 2;
    const maxX = Math.max(src.x + src.width, tgt.x + tgt.width) + radius * 2;
    const minY = Math.min(src.y, tgt.y) - radius * 2;
    const maxY = Math.max(src.y + src.height, tgt.y + tgt.height) + radius * 2;
    if (px < minX || px > maxX || py < minY || py > maxY) continue;

    // Sample the edge path at N points and check distance
    const points = sampleEdgePath(e, src, tgt, 20);
    for (const pt of points) {
      if (Math.hypot(px - pt.x, py - pt.y) <= radius) return e;
    }
  }
  return null;
}

/* ─── Sample points along an edge path ─── */
function sampleEdgePath(
  e: FlowEdge,
  src: FlowNode,
  tgt: FlowNode,
  n: number,
): { x: number; y: number }[] {
  const sb = nodeBounds(src);
  const tb = nodeBounds(tgt);
  const p0 = portPosition(sb, e.sourcePort);
  const p3 = portPosition(tb, e.targetPort);

  if (e.routing === 'straight') {
    return sampleLine(p0, p3, n);
  }
  if (e.routing === 'curved') {
    const { cp1, cp2 } = curvedControlPoints(p0, p3, e.sourcePort, e.targetPort);
    return sampleCubicBezier(p0, cp1, cp2, p3, n);
  }
  // orthogonal — sample the polyline segments
  const segs = orthogonalSegments(p0, p3, e.sourcePort, e.targetPort);
  const pts: { x: number; y: number }[] = [];
  const perSeg = Math.max(2, Math.floor(n / segs.length));
  for (let i = 0; i < segs.length - 1; i++) {
    pts.push(...sampleLine(segs[i], segs[i + 1], perSeg));
  }
  return pts;
}

/* ─── Bezier helpers (shared with EdgeRenderer) ─── */
export function curvedControlPoints(
  p0: { x: number; y: number },
  p3: { x: number; y: number },
  srcPort: string,
  tgtPort: string,
): { cp1: { x: number; y: number }; cp2: { x: number; y: number } } {
  const dist = Math.max(Math.abs(p3.x - p0.x), Math.abs(p3.y - p0.y), 60) * 0.5;

  let cp1 = { x: p0.x, y: p0.y };
  switch (srcPort) {
    case 'right':  cp1.x += dist; break;
    case 'left':   cp1.x -= dist; break;
    case 'bottom': cp1.y += dist; break;
    case 'top':    cp1.y -= dist; break;
  }

  let cp2 = { x: p3.x, y: p3.y };
  switch (tgtPort) {
    case 'left':   cp2.x -= dist; break;
    case 'right':  cp2.x += dist; break;
    case 'top':    cp2.y -= dist; break;
    case 'bottom': cp2.y += dist; break;
  }

  return { cp1, cp2 };
}

export function orthogonalSegments(
  p0: { x: number; y: number },
  p3: { x: number; y: number },
  srcPort: string,
  tgtPort: string,
): { x: number; y: number }[] {
  const isHSrc = srcPort === 'left' || srcPort === 'right';
  const isHTgt = tgtPort === 'left' || tgtPort === 'right';

  if (isHSrc && isHTgt) {
    // H-V-H
    const midX = (p0.x + p3.x) / 2;
    return [p0, { x: midX, y: p0.y }, { x: midX, y: p3.y }, p3];
  }
  if (!isHSrc && !isHTgt) {
    // V-H-V
    const midY = (p0.y + p3.y) / 2;
    return [p0, { x: p0.x, y: midY }, { x: p3.x, y: midY }, p3];
  }
  if (isHSrc && !isHTgt) {
    // H then V
    return [p0, { x: p3.x, y: p0.y }, p3];
  }
  // V then H
  return [p0, { x: p0.x, y: p3.y }, p3];
}

/* ─── Sampling utilities ─── */
function sampleLine(a: { x: number; y: number }, b: { x: number; y: number }, n: number) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return pts;
}

function sampleCubicBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  n: number,
) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t  = i / n;
    const t2 = t * t, t3 = t2 * t;
    const m  = 1 - t, m2 = m * m, m3 = m2 * m;
    pts.push({
      x: m3 * p0.x + 3 * m2 * t * p1.x + 3 * m * t2 * p2.x + t3 * p3.x,
      y: m3 * p0.y + 3 * m2 * t * p1.y + 3 * m * t2 * p2.y + t3 * p3.y,
    });
  }
  return pts;
}

/* ─── Nodes inside a selection rectangle ─── */
export function nodesInRect(
  nodes: FlowNode[],
  rx: number, ry: number, rw: number, rh: number,
): string[] {
  const minX = rx, maxX = rx + rw;
  const minY = ry, maxY = ry + rh;
  return nodes
    .filter(n => {
      // Node overlaps rect if any part intersects
      return n.x < maxX && n.x + n.width > minX &&
             n.y < maxY && n.y + n.height > minY;
    })
    .map(n => n.id);
}
