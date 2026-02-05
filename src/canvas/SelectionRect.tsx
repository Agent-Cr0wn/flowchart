/**
 * Blue rubber-band rectangle drawn while the user marquee-selects.
 */
interface Props {
  x1: number; y1: number;   // canvas-space start
  x2: number; y2: number;   // canvas-space current mouse
}

export default function SelectionRect({ x1, y1, x2, y2 }: Props) {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);

  return (
    <rect
      x={x} y={y} width={w} height={h}
      fill="rgba(96,165,250,0.12)"
      stroke="#60a5fa"
      strokeWidth={1.5}
      strokeDasharray="5 3"
      pointerEvents="none"
    />
  );
}
