import type { FlowNode, NodeShape } from '../types';
import { SHAPE_DEFAULTS } from '../types';

/**
 * Approximate character width for the default 14px font at 600 weight.
 * This is a rough average for mixed-case text.
 */
const CHAR_WIDTH = 8.5;

/**
 * Line height used in NodeRenderer
 */
const LINE_HEIGHT = 18;

/**
 * Padding around text within a node
 */
const TEXT_PADDING = 24;

/**
 * Minimum node dimensions
 */
const MIN_WIDTH = 80;
const MIN_HEIGHT = 40;

/**
 * Calculate the ideal node size based on text content.
 * Returns dimensions that will accommodate the text with proper padding.
 */
export function calculateTextSize(label: string): { width: number; height: number } {
  const lines = label.split('\n');

  // Find the longest line for width calculation
  const maxLineLength = Math.max(...lines.map(l => l.length), 0);

  // Calculate dimensions
  const width = Math.max(MIN_WIDTH, maxLineLength * CHAR_WIDTH + TEXT_PADDING * 2);
  const height = Math.max(MIN_HEIGHT, lines.length * LINE_HEIGHT + TEXT_PADDING * 2);

  return { width, height };
}

/**
 * Auto-resize a node based on its label text.
 * Returns a partial FlowNode with updated width/height.
 */
export function autoResizeNode(node: FlowNode): Partial<FlowNode> {
  const { width, height } = calculateTextSize(node.label);

  // Get the default size for this shape as a baseline
  const defaults = SHAPE_DEFAULTS[node.shape];

  // Only auto-resize if the current size is the default size
  // This prevents overriding manual size adjustments
  const isDefaultSize = node.width === defaults.width && node.height === defaults.height;

  if (isDefaultSize) {
    return { width, height };
  }

  // If manually sized, still grow if text is too large
  const { width: neededWidth, height: neededHeight } = calculateTextSize(node.label);
  const updates: Partial<FlowNode> = {};

  if (neededWidth > node.width) {
    updates.width = neededWidth;
  }
  if (neededHeight > node.height) {
    updates.height = neededHeight;
  }

  return updates;
}
