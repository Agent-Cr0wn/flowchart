import type { FlowNode, FlowEdge } from '../types';

export const sampleNodes: FlowNode[] = [
  {
    id: 's1', shape: 'ellipse', label: 'Start',
    x: 220, y: 30, width: 140, height: 56,
    fillColor: '#22c55e', strokeColor: '#16a34a', textColor: '#ffffff',
  },
  {
    id: 's2', shape: 'parallelogram', label: 'Read Input',
    x: 195, y: 140, width: 190, height: 58,
    fillColor: '#a855f7', strokeColor: '#7c3aed', textColor: '#ffffff',
  },
  {
    id: 's3', shape: 'diamond', label: 'Valid?',
    x: 205, y: 260, width: 170, height: 95,
    fillColor: '#f59e0b', strokeColor: '#d97706', textColor: '#ffffff',
  },
  {
    id: 's4', shape: 'rectangle', label: 'Process Data',
    x: 60,  y: 420, width: 160, height: 58,
    fillColor: '#3b82f6', strokeColor: '#2563eb', textColor: '#ffffff',
  },
  {
    id: 's5', shape: 'rectangle', label: 'Show Error',
    x: 360, y: 420, width: 160, height: 58,
    fillColor: '#ef4444', strokeColor: '#dc2626', textColor: '#ffffff',
  },
  {
    id: 's6', shape: 'roundedRect', label: 'Save Result',
    x: 60,  y: 540, width: 160, height: 58,
    fillColor: '#06b6d4', strokeColor: '#0891b2', textColor: '#ffffff',
  },
  {
    id: 's7', shape: 'hexagon', label: 'Log',
    x: 60,  y: 660, width: 160, height: 64,
    fillColor: '#ec4899', strokeColor: '#db2777', textColor: '#ffffff',
  },
  {
    id: 's8', shape: 'ellipse', label: 'End',
    x: 220, y: 780, width: 140, height: 56,
    fillColor: '#22c55e', strokeColor: '#16a34a', textColor: '#ffffff',
  },
];

export const sampleEdges: FlowEdge[] = [
  {
    id: 'se1', sourceId: 's1', sourcePort: 'bottom',
    targetId: 's2', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
  {
    id: 'se2', sourceId: 's2', sourcePort: 'bottom',
    targetId: 's3', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
  {
    id: 'se3', sourceId: 's3', sourcePort: 'left',
    targetId: 's4', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#22c55e', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: 'Yes',
  },
  {
    id: 'se4', sourceId: 's3', sourcePort: 'right',
    targetId: 's5', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#ef4444', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: 'No',
  },
  {
    id: 'se5', sourceId: 's4', sourcePort: 'bottom',
    targetId: 's6', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
  {
    id: 'se6', sourceId: 's6', sourcePort: 'bottom',
    targetId: 's7', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
  {
    id: 'se7', sourceId: 's7', sourcePort: 'bottom',
    targetId: 's8', targetPort: 'top',
    routing: 'curved', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
  {
    id: 'se8', sourceId: 's5', sourcePort: 'bottom',
    targetId: 's8', targetPort: 'right',
    routing: 'orthogonal', lineStyle: 'dashed', color: '#ef4444', strokeWidth: 2,
    startArrow: 'none', endArrow: 'classic', label: '',
  },
];
