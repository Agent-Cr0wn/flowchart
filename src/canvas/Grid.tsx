/**
 * Two-level SVG grid: minor lines every 20 px, major lines every 100 px.
 * Lives inside the same <g> as nodes/edges so it pans and zooms with content.
 */
export default function Grid() {
  return (
    <>
      <defs>
        {/* Minor grid cell */}
        <pattern id="gridMinor" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
        </pattern>
        {/* Major grid cell (5×5 minor cells) */}
        <pattern id="gridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="url(#gridMinor)" />
          <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Large rect that always covers the visible area regardless of pan */}
      <rect
        x="-10000" y="-10000"
        width="20000" height="20000"
        fill="url(#gridMajor)"
      />
    </>
  );
}
