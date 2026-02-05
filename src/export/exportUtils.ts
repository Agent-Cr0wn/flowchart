import type { FlowNode, FlowEdge } from '../types';

/* ─── Shared: content bounding box ─── */
function contentBounds(nodes: FlowNode[]): { minX: number; minY: number; maxX: number; maxY: number } {
  if (nodes.length === 0) return { minX: 0, minY: 0, maxX: 400, maxY: 300 };
  return {
    minX: Math.min(...nodes.map(n => n.x)),
    minY: Math.min(...nodes.map(n => n.y)),
    maxX: Math.max(...nodes.map(n => n.x + n.width)),
    maxY: Math.max(...nodes.map(n => n.y + n.height)),
  };
}

/* ─── Produce a clean, content-fitted SVG clone ─── */
function prepareExportClone(nodes: FlowNode[], padding = 40, bgColor = '#12121f'): SVGSVGElement {
  const svg = document.querySelector('#flowchart-svg') as SVGSVGElement | null;
  if (!svg) throw new Error('No SVG element found');

  const clone = svg.cloneNode(true) as SVGSVGElement;

  // Strip pan/zoom transform — content lives in raw canvas coordinates
  const g = clone.querySelector('g');
  if (g) g.removeAttribute('transform');

  // ── Remove interactive chrome ──
  clone.querySelectorAll(
    'circle[r="6"], '          +  // connection ports
    'circle[r="5"], '          +  // resize handles
    'rect[stroke-dasharray], ' +  // node-selection highlights + marquee rect
    'path[stroke-dasharray="6 3"], ' +  // edge-draw preview line
    'path[stroke="transparent"], ' +    // invisible edge hit-area paths
    'foreignObject, '          +  // inline label editor
    'rect[x="-10000"]'            // grid background
  ).forEach(el => el.remove());

  // Remove unused grid pattern defs
  clone.querySelectorAll('#gridMinor, #gridMajor').forEach(el => el.remove());

  // ── Fit viewBox to content ──
  const b  = contentBounds(nodes);
  const w  = (b.maxX - b.minX) + padding * 2;
  const h  = (b.maxY - b.minY) + padding * 2;
  const ox = b.minX - padding;
  const oy = b.minY - padding;

  // Background rect (CSS `background` on <svg> doesn't render in standalone viewers)
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('x',      String(ox));
  bg.setAttribute('y',      String(oy));
  bg.setAttribute('width',  String(w));
  bg.setAttribute('height', String(h));
  bg.setAttribute('fill',   bgColor);
  if (g && g.firstChild) g.insertBefore(bg, g.firstChild);
  else if (g) g.appendChild(bg);

  clone.setAttribute('viewBox', `${ox} ${oy} ${w} ${h}`);
  clone.setAttribute('width',  String(w));
  clone.setAttribute('height', String(h));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.removeAttribute('style');  // drop display:block / background

  return clone;
}

/* ─── Render a clean SVG onto an offscreen canvas ─── */
async function svgToCanvas(nodes: FlowNode[], scale: number, bgColor = '#12121f'): Promise<HTMLCanvasElement> {
  const clone = prepareExportClone(nodes, 40, bgColor);

  const baseW = parseFloat(clone.getAttribute('width')!);
  const baseH = parseFloat(clone.getAttribute('height')!);
  const w = Math.round(baseW * scale);
  const h = Math.round(baseH * scale);
  clone.setAttribute('width',  String(w));
  clone.setAttribute('height', String(h));

  const svgStr = new XMLSerializer().serializeToString(clone);
  // data: URL is more reliable than blob URL for SVG → Image rendering,
  // especially in sandboxed / hardened environments (SES, CSP, etc.).
  const url = 'data:image/svg+xml,' + encodeURIComponent(svgStr);

  const canvas = document.createElement('canvas');
  canvas.width  = w;
  canvas.height = h;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error('SVG render failed'));
    img.src = url;
  });
}

/* ─── Download helper ─── */
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href    = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ══════════════════════════════════════════════════════ */
/*  Public API                                            */
/* ══════════════════════════════════════════════════════ */

/** Download the current flowchart as a standalone SVG file. */
export function exportSVG(nodes: FlowNode[]) {
  const clone = prepareExportClone(nodes);
  const str   = '<?xml version="1.0" encoding="UTF-8"?>\n' +
                new XMLSerializer().serializeToString(clone);
  downloadBlob(new Blob([str], { type: 'image/svg+xml' }), 'flowchart.svg');
}

/** Download as PNG (2× retina by default). */
export async function exportPNG(nodes: FlowNode[], scale = 2) {
  const canvas = await svgToCanvas(nodes, scale);
  canvas.toBlob(blob => {
    if (blob) downloadBlob(blob, 'flowchart.png');
  }, 'image/png');
}

/** Download as PDF (white background, scaled to fit page). */
export async function exportPDF(nodes: FlowNode[]) {
  const canvas  = await svgToCanvas(nodes, 2, '#ffffff');
  const dataUrl = canvas.toDataURL('image/png');

  // Dynamic import — jsPDF only loads when the user actually exports
  const { jsPDF } = await import('jspdf');

  // Canvas was rendered at 2×; divide back to logical px
  const imgW = canvas.width  / 2;
  const imgH = canvas.height / 2;

  // px → mm  (1 px ≈ 0.2646 mm @ 96 dpi)
  const toMM = (px: number) => px * 0.2646;
  const mmW  = toMM(imgW);
  const mmH  = toMM(imgH);

  const orientation = mmW > mmH ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ orientation, unit: 'mm' });

  const pageW = pdf.internal.pageSize.getWidth() - 20;  // 10 mm margin each side
  const ratio = pageW / mmW;
  const pageH = mmH * ratio;

  pdf.addImage(dataUrl, 'PNG', 10, 10, pageW, pageH);
  pdf.save('flowchart.pdf');
}

/** Save current flowchart state as JSON. */
export function saveJSON(nodes: FlowNode[], edges: FlowEdge[]) {
  const data = {
    version:  1,
    nodes,
    edges,
    metadata: { createdAt: new Date().toISOString() },
  };
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'flowchart.json');
}

/** Load a flowchart JSON file → { nodes, edges } or null on parse error. */
export function loadJSON(file: File): Promise<{ nodes: FlowNode[]; edges: FlowEdge[] } | null> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        resolve({ nodes: data.nodes ?? [], edges: data.edges ?? [] });
      } catch {
        resolve(null);
      }
    };
    reader.onerror = () => resolve(null);
    reader.readAsText(file);
  });
}
