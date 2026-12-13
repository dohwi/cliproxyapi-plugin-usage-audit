# Plugin dashboard design

Usage-audit embeds the actual exported dohwi-ui **SegmentedControl**, **DatePicker** (`mode="range"`), **Calendar**, **Popover**, and **Select** React components with their Radix dependencies.

## Components and form state

- `usage-audit/ui/vendor/` contains the dohwi-ui source components. `entry.tsx` connects them to the existing query state. `npm ci && npm run build` in that directory updates the marked CSS/JS regions in `usage-audit/internal/plugin/dashboard.html`.
- The dashboard is self-contained: React/Radix are bundled, with no CDN or external JavaScript request. Normal Go builds use the checked-in bundle and need no Node tooling.
- SegmentedControl owns its radio keyboard model and measured sliding indicator. The adapter only calls `setPreset` and supplies controlled values.
- One range DatePicker replaces the two single-date popups. First selection is an uncommitted draft; hovering/focusing previews the range. Second selection orders both endpoints and commits them atomically, issuing one query. Escape/outside dismissal discards the draft. A same-day range is valid.
- Hidden native dates and selects remain backing fields for the existing query/validation code. Native programmatic writes, option refreshes and resets update the React controls.
- Radix owns Select/Popover focus, pointer selection, dismissals, scrolling and collision handling. A real pointer press/release regression covers the old blur-before-click bug, which affected both standalone and iframe dashboards.

## Layout

- Visual system follows design-principles (macOS HIG x Resend Hairline x shadcn Nova): neutral palette (light `#fff`/`#f5f5f7`, `#2563eb` accent; dark `#101012`/`#161619`, `#60a5fa` accent), `1px` hairline `--bg-group` cards (`--group-border`, 8px radius), 4px soft-tinted badges (20px, no border), 6px/4px segmented tabs, and **hybrid zero-shadow**: shadows are removed everywhere (cards, dialog, toast, dark surfaces); only `--shadow-overlay` is allowed on light non-modal popovers (select, popover, language menu). The record dialog is flat (`1px solid var(--ov-border)`, 8px radius).
- Focus uses `outline: 2px solid var(--ctl)` (offset `-1px` on bordered inputs/selects, `2px` on buttons). Disabled controls use explicit muted tokens (`--disabled-*`), not opacity, so the disabled date range stays legible.
- Motion is 80–140ms; breakdown tabs use a fixed-width highlight with transform only; popovers and dialogs shift+fade only (no scale). Skeletons are static.
- Top clearance: one `:root { --dashboard-top-offset: 88px; }`, never varied by media query. Radix scroll-lock (`body[data-scroll-locked]`, set while Select/DatePicker is open) keeps `padding-top: var(--dashboard-top-offset) !important`.
- Selects: 38px trigger, 15px text, 16px chevron, 4px gap, 4px inset and 32px rows. Use a neutral highlight distinct from the surface in both themes and a 14px trailing check for the committed value. At ≤767px use 44px controls, rows and calendar days with 16px input text.
- Keep lists below the host toolbar even for scrolled triggers. Portal outside scrolling panels (inside the active dialog); keep long menus scrollable. Test press/release, touch, typeahead, Home/End, Escape with focus return, and refresh while open.
- Use bundled decorative marks next to text, never as the only identifier. Requests show the serving provider (under the model on mobile); model filters and model aggregates use the model family. Unknown routes remain unbranded. Mistral Vibe and the API fallback share a provider option and aggregate (`provider_group=mistral`); request details retain the raw route. The `provider` parameter remains exact.
- Usage aggregation and recent-request ledgers are rendered with the actual exported dohwi-ui `TableContainer`, `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, and `TableCell` React primitives. The source is vendored at `scripts/dashboard-ui/vendor/table.tsx`; the adapter only adds the existing dense widths, sticky header, right-aligned numeric cells, scroll height, and record click behavior. dohwi-ui owns the rounded outer border and row rules—there are no per-column vertical borders or handwritten replacement table markup. Empty/loading/data states all use the same Table component tree.
- Usage trends are always visible in a labelled section; no details/summary disclosure or collapse listener remains.
- Calendar week rows do not inherit the data-table Hover/cursor rules; only individual days/range bands are highlighted.
- Keep the menu name, h1 and document title identical across languages. The header pairs the menu icon (40px) and 26px title (20px on mobile) with an 8px-spaced action row. At ≤429px compact the logo, gaps and title, not the touch targets. Panels render in place. Counter changes pulse each group at most once per update. Allow two lines for exact KPI counts without shifting the chart.
- Initial summary/records requests start before React initialization, and each first-load panel renders as soon as its response arrives. Subsequent refreshes commit atomically so failures preserve the previous data, cursor and diff baseline.
- Recent-record paging scans the immutable snapshot frontier with a bounded `limit+1` index heap instead of copying/sorting every matching record. Timestamp/sequence ordering and cursor anchors remain unchanged; out-of-order/backdated records are not skipped. `BenchmarkRecordsPageTopK` and `BenchmarkRecordsPageChronological` compare the old reference path with the bounded implementation (in-memory synthetic workloads, not end-to-end latency).
- Reduced-motion preferences disable dohwi-ui animations. Popup styles and indicator motion come from exported dohwi-ui CSS.

## Validation

```sh
make verify-quota verify-usage
PLAYWRIGHT_MODULE=/path/to/playwright node usage-audit/scripts/test-usage-dashboard-loading.cjs
PLAYWRIGHT_MODULE=/path/to/playwright node usage-audit/scripts/test-usage-dashboard-layout.cjs
PLAYWRIGHT_MODULE=/path/to/playwright node scripts/test-dashboard-headers.cjs
bash scripts/preview-server/preview.sh start
PLAYWRIGHT_MODULE=/path/to/playwright node scripts/preview-server/ui-interaction-verify.cjs
PLAYWRIGHT_MODULE=/path/to/playwright node scripts/preview-server/segdate-verify.cjs
PLAYWRIGHT_MODULE=/path/to/playwright node scripts/preview-server/select-verify.cjs
PLAYWRIGHT_MODULE=/path/to/playwright node scripts/preview-server/motion-verify.cjs
```
