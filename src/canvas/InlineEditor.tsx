import { useRef, useEffect } from 'react';
import type { FlowNode } from '../types';

interface Props {
  node: FlowNode;
  onCommit: (id: string, label: string) => void;
  onCancel: () => void;
}

/**
 * Renders a <foreignObject> at the node's bounding box (canvas-space).
 * Lives inside the same transformed <g> as the node — no coordinate conversion needed.
 */
export default function InlineEditor({ node, onCommit, onCancel }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    textareaRef.current?.select();
  }, []);

  const handleKey = (e: React.KeyboardEvent) => {
    // Enter is left alone — native newline in textarea
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  const handleBlur = () => {
    onCommit(node.id, textareaRef.current?.value ?? node.label);
  };

  return (
    <foreignObject
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    >
      <textarea
        ref={textareaRef}
        className="inline-edit-input"
        defaultValue={node.label}
        onKeyDown={handleKey}
        onBlur={handleBlur}
        // Stop events from bubbling into SVG gesture handlers
        onMouseDown={e => e.stopPropagation()}
        onClick={e => e.stopPropagation()}
      />
    </foreignObject>
  );
}
