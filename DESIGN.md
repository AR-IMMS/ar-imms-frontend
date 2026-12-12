# DESIGN.md — AR-IMMS Architectural Blueprint & CAD System

> Surface mode: **Operate** — precision, scannability, zero-blur surfaces, and equal Dark & Light parity take precedence over decorative effects.

## 1. Visual Direction
**Architectural Blueprint & CAD Precision**: Crisp `1px` structural hairlines, orthogonal drafting grid (`.blueprint-grid`), monochrome slate/paper surfaces, and calibrated entity-type color coding so operators can read topology depth, U-slot capacity, and placement history at a glance under both control-room dark lighting and bright office/data-center floor lighting.

## 2. Typography (`src/app/layout.tsx`, `src/app/globals.css`)
- **UI & Headings (`--font-sans` / `--font-display`)**: `IBM Plex Sans` (`400`, `500`, `600`, `700`; `latin` + `vietnamese`).
- **Telemetry, Coordinates, IDs & Code (`--font-mono`)**: `IBM Plex Mono` (`400`, `500`, `600`, `700`; `latin` + `vietnamese`) paired with `tabular-nums`.
- **Minimum font size**: `12px` (`text-xs`) across interactive labels, badges, counts, and timestamps. Avoid uppercase letter-spaced eyebrows above modal or page titles.

## 3. Dual-Theme Palette & Verified Contrast (`src/app/globals.css`)

| Token | Dark (`:root`, `color-scheme: dark`) | Light (`.light`, `color-scheme: light`) | Usage |
|---|---|---|---|
| `--background` | `#0d1117` | `#f5f7fa` | Viewport canvas & recessed detail panel body |
| `--surface-1` | `#151b23` | `#ffffff` | TopBar, Sidebar, Left Rail, `<DetailSection>`, cards |
| `--surface-2` | `#1e2633` | `#ebf0f5` | Hover surfaces, segmented controls, module headers |
| `--surface-3` | `#263142` | `#dde5ee` | Pressed/elevated hover states |
| `--foreground` | `#f0f6fc` (`17.39:1` on bg) | `#0f172a` (`16.63:1` on bg) | Primary text |
| `--muted-foreground` | `#919db0` (`6.31:1` on surface-1) | `#475569` (`7.58:1` on surface-1) | Secondary labels & timestamps |
| `--border` / `--input` | `#2a3444` | `#d5dde6` | `1px` hairlines & dividers |
| `--primary` / `--primary-foreground` | `#38bdf8` / `#082f49` (`6.48:1`) | `#026aa2` / `#ffffff` (`5.86:1`) | Primary CTA, focus ring (`--ring`), active nav |
| `--destructive` / `--destructive-foreground` | `#f87171` / `#0d1117` (`6.84:1`) | `#b91c1c` / `#ffffff` (`6.47:1`) | Destructive solid CTAs & badges |
| `--amber` / `--amber-foreground` | `#fbbf24` / `#0d1117` (`11.67:1`) | `#9a3412` / `#ffffff` (`6.0:1+` on `surface-2`) | Warnings, walkways, unmap actions |
| `--neon-green` | `#4ade80` (`9.94:1`) | `#15803d` (`5.02:1`) | Active/healthy lifecycle state & current timeline marker |

### Entity Semantic Accents
Use `--entity-*` consistently for domain icons, chips, and elevation bars rather than generic cyan/purple:
- **Site** (`--entity-site`): `#cbd5e1` (dark) / `#334155` (light)
- **Room** (`--entity-room`): `#38bdf8` (dark) / `#026aa2` (light)
- **Rack** (`--entity-rack`): `#2dd4bf` (dark) / `#0f766e` (light)
- **Node** (`--entity-node`): `#60a5fa` (dark) / `#0369a1` (light)

## 4. Layout & Structural Primitives
- **3-Column Asset Workspace**:
  - **Left Rail (`AssetLeftRail`)**: Single `288px` docked rail (`Topology` | `Unmapped` tabs + collapse state) that overlays `< md` with backdrop instead of squashing the canvas. Preserves selection when toggling rail tabs or collapsing.
  - **Center Floor Canvas (`RoomCanvasViewport`)**: `.blueprint-grid` background with floating `<WorkspaceBreadcrumbs />` top-left and zoom/walkway dock `bottom-4 right-4`. Empty/walkway/rack cells use `min-h-80 h-full` so grid rows grow safely under browser zoom or larger font settings.
  - **Right Detail Panels (`Site`/`Room`/`Rack`/`NodeDetailPanel`)**: `380px` docked (`xl:`) or slide-over with backdrop + `Escape` dismissal (`< xl`). Sticky header (`bg-surface-1`) + recessed body (`bg-background`) organized into `<DetailSection>` modules (`surface-2/80` header bar + count pill). Closing (`X` or `Escape`) dismisses immediately in one step.
- **Modals (`ModalLayout`)**: Solid `bg-surface-1 border-border` container with `Escape` closing (guarded by `isPending`), Tab focus trapping, and automatic focus restoration.
- **Popovers & Tooltips (`Tooltip`)**: Solid `bg-popover text-popover-foreground border-border shadow-md`, triggered on both hover and `focus-within`.

## 5. Motion, Accessibility & Browser Surfaces
- Animate transform/opacity only on progress bars (`scaleX` + `origin-left`), avoiding layout width transitions on repeated cards.
- Honor `@media (prefers-reduced-motion: reduce)` selectively: snap non-essential transitions and freeze skeleton pulse at steady opacity (`0.72`), while slowing spinners (`1.5s`) rather than hiding active loading feedback.
- Style `::selection`, `.custom-scrollbar`, `<select>/<option>`, and `focus-visible:ring-2 focus-visible:ring-ring` directly from theme variables.

## 6. Guardrails (Do / Don't)
- **Do** pair solid colored action buttons with their explicit `-foreground` token (`bg-destructive text-destructive-foreground`, `bg-amber text-amber-foreground`).
- **Don't** introduce radial glows, neon outer box-shadows, `backdrop-blur` glass cards, left/right colored border stripes inside rounded containers, or `< 12px` labels.
