import type { FlowNode, FlowEdge } from '../types';

export type LayoutDirection = 'top-down' | 'left-right';

/**
 * BFS-based hierarchical layout.
 * Returns a new array of nodes with updated (x, y); edges are unchanged.
 */
export function hierarchicalLayout(
  nodes: FlowNode[],
  edges: FlowEdge[],
  direction: LayoutDirection = 'top-down',
): FlowNode[] {
  if (nodes.length === 0) return [];

  /* ─── 1. Build adjacency & in-degree ─── */
  const children  = new Map<string, string[]>();
  const inDegree  = new Map<string, number>();

  nodes.forEach(n => {
    children.set(n.id, []);
    inDegree.set(n.id, 0);
  });

  edges.forEach(e => {
    const ch = children.get(e.sourceId);
    if (ch) ch.push(e.targetId);
    inDegree.set(e.targetId, (inDegree.get(e.targetId) ?? 0) + 1);
  });

  /* ─── 2. BFS level assignment (max-level for shared nodes) ─── */
  const level = new Map<string, number>();
  const roots = nodes.filter(n => (inDegree.get(n.id) ?? 0) === 0);

  // If no roots (pure cycle), pick first node
  const starts = roots.length > 0 ? roots : [nodes[0]];
  const queue: string[] = [];

  starts.forEach(r => {
    level.set(r.id, 0);
    queue.push(r.id);
  });

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curLevel = level.get(cur)!;
    for (const kid of (children.get(cur) ?? [])) {
      const newLevel = curLevel + 1;
      if (!level.has(kid) || level.get(kid)! < newLevel) {
        level.set(kid, newLevel);
        queue.push(kid);
      }
    }
  }

  // Any disconnected nodes default to level 0
  nodes.forEach(n => { if (!level.has(n.id)) level.set(n.id, 0); });

  /* ─── 3. Group by level ─── */
  const maxLevel = Math.max(...level.values());
  const groups: FlowNode[][] = Array.from({ length: maxLevel + 1 }, () => []);
  const nodeById = new Map(nodes.map(n => [n.id, n]));
  level.forEach((lv, id) => {
    const n = nodeById.get(id);
    if (n) groups[lv].push(n);
  });

  /* ─── 4. Position nodes ─── */
  const hGap = 60;   // gap between sibling nodes
  const vGap = 90;   // gap between levels

  const result: FlowNode[] = [];

  // First pass: compute level heights/widths for centering
  const levelSizes = groups.map(g => {
    const primary = g.reduce((s, n) => s + (direction === 'top-down' ? n.width : n.height), 0);
    return primary + (g.length - 1) * hGap;
  });

  groups.forEach((group, lv) => {
    const totalPrimary = levelSizes[lv];
    let offset = -totalPrimary / 2;   // center around 0

    // Secondary (cross-axis) position: sum of previous levels' max secondary + gap
    let secondary = 0;
    for (let i = 0; i < lv; i++) {
      const maxSec = Math.max(...groups[i].map(n => direction === 'top-down' ? n.height : n.width));
      secondary += maxSec + vGap;
    }

    group.forEach(n => {
      const primary = direction === 'top-down' ? n.width : n.height;
      if (direction === 'top-down') {
        result.push({ ...n, x: offset, y: secondary });
      } else {
        result.push({ ...n, x: secondary, y: offset });
      }
      offset += primary + hGap;
    });
  });

  return result;
}
