# Flowchart Builder

A single-page flowchart editor built with React + TypeScript. No external graph library — all layout, routing, and rendering is hand-rolled.

## Getting Started

```sh
npm install
npm run dev          # dev server → http://localhost:5173
npm run build        # production build → dist/
npm run preview      # serve the production build locally
```

## Features

- **Shapes** — Rectangle, rounded rectangle, diamond, ellipse, parallelogram, cylinder, and more. Drag from the palette or double-click the canvas to add.
- **Multi-line labels** — Press Enter while editing a label to add newlines.
- **Edges** — Three routing styles: curved (cubic Bézier), straight, and orthogonal. Configurable arrow types (classic, open, block) on both ends.
- **Styling** — Per-node fill, stroke, and text colors. Per-edge color, stroke width, and line style (solid, dashed, dotted).
- **Auto-layout** — BFS hierarchical layout in top-down or left-right direction.
- **Undo / Redo** — Full undo stack (Ctrl+Z / Ctrl+Shift+Z). Selection changes are excluded from history.
- **Persistence** — State auto-saves to `localStorage`.
- **Export** — SVG (vector), PNG (2× retina), PDF (auto-oriented, scaled to page), and JSON save/load.

## Deployment to a Sub-path

If you host the app at a path other than `/` (e.g. `/flowchart/`), update `base` in `vite.config.ts` before building:

```ts
export default defineConfig({
  base: '/flowchart/',   // match your hosting path
  plugins: [react()],
});
```

Then run `npm run build` and upload `dist/` to that path on your server.

## Project Structure

```
src/
├── canvas/
│   ├── SVGCanvas.tsx        # Main canvas — pan/zoom, gesture state machine
│   ├── EdgeRenderer.tsx     # Edge paths + labels
│   ├── NodeRenderer.tsx     # Node shapes + ports + labels
│   ├── MarkerDefs.tsx       # SVG arrow markers (one per color)
│   ├── InlineEditor.tsx     # Textarea overlay for label editing
│   └── Grid.tsx             # Background grid
├── export/
│   └── exportUtils.ts       # SVG / PNG / PDF / JSON export
├── layout/
│   └── hierarchicalLayout.ts # BFS tree layout
├── shapes/
│   └── shapePaths.ts        # Pure geometry — SVG path strings + port positions
├── state/
│   ├── useFlowchart.ts      # Undo/redo hook + localStorage persistence
│   ├── reducer.ts           # State reducer
│   ├── actions.ts           # Action types + ID generators
│   └── sampleData.ts        # Default flowchart on first load
├── ui/
│   ├── Toolbar.tsx           # Top toolbar (file, export, layout, zoom)
│   ├── ShapePalette.tsx      # Left-side shape palette
│   └── PropertiesPanel.tsx   # Right-side style editor
├── utils/
│   └── hitTest.ts            # Click detection + edge routing helpers
├── types/
│   └── index.ts              # All shared TypeScript types + defaults
└── styles/
    └── global.css            # App layout (CSS Grid) + dark theme
```
