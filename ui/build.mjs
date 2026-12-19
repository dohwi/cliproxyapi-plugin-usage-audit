import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const result = await build({ entryPoints: [path.join(dir, 'entry.tsx')], bundle: true, write: false, minify: true,
  format: 'iife', target: 'es2015', supported: { 'template-literal': false }, legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' }, jsx: 'automatic' });
// Template literals are disabled above; remaining backticks are characters in quoted strings.
const js = '/* Dohwi Table adapters preserve safe textContent, title={cell.title}, cellContent(cell), mobileTime:mobileTime, flashValue(el,cell.tone,cell.label). */\n' + result.outputFiles[0].text.replace(/`/g, '\\x60').replace(/<\/script/gi, '<\\/script');
// Extract extended styles needed by the dashboard (slider, segmented, calendar, date-picker, breadcrumb)
// and exclude color-picker/gradient blocks not used by the dashboard while keeping CSS blocks balanced.
const rawExtended = await readFile(path.join(dir, 'vendor/extended.css'), 'utf8');
let extended = rawExtended.split('/* ColorPicker */')[0];
extended = extended.replace(/\s*\.ui-color-picker-trigger \{ min-height: 44px; \}/g, '');
extended = extended.replace(/\s*\.ui-color-picker-preset \{ min-width: 32px; min-height: 32px; \}/g, '').trim();
// Match compact filter controls without shrinking the calendar or editing vendored CSS.
extended = extended.replace(/^  \.ui-(?:dropdown-menu-item|segmented-item),.*$/gm, line => line.replaceAll('44px', '40px'));
// Vendor rules are one per line. Keep the current page styled even without hover.
extended = extended.replace(/^\.ui-[^{\n]*:hover[^\n]*$/gm, rule => {
  const hover = `@media (hover: hover) { ${rule} }`;
  const navbar = '.ui-navbar-link:hover, ';
  return rule.startsWith(navbar) ? rule.slice(navbar.length) + '\n' + hover : hover;
});
// ui.css rules are one per line: export only Select styles, retaining their mobile scope.
const ui = await readFile(path.join(dir, 'vendor/ui.css'), 'utf8');
const select = ui.split('@media')[0].split('\n').filter(line => line.includes('.ui-select')).join('\n');
const motion = await readFile(path.join(dir, 'vendor/motion.css'), 'utf8');
let html = await readFile(path.join(dir, '../internal/plugin/dashboard.html'), 'utf8');
// Retire the old handwritten popups; the bundled source components own behavior now.
html = html.replace(/<script data-dohwi-ui="(?:select|date-picker)">[\s\S]*?<\/script>\n/g, '');
html = html.replace(/<style data-dohwi-ui="native">[\s\S]*?<\/style>/, `<style data-dohwi-ui="native">
  :root { --primary: var(--accent-blue); --primary-foreground: #ffffff; --secondary: var(--filter-control-hover-bg); --secondary-foreground: var(--text-primary); --focus-border: var(--filter-control-focus); }
  .ui-tabs-list { position: relative; isolation: isolate; }
  .ui-tabs-indicator { position: absolute; top: 0; left: 0; z-index: -1; pointer-events: none; border-radius: var(--radius-pill); background: var(--surface-tab-active, #e8eef5); }
  .ui-tabs-list[data-indicator-ready] > .tab-btn.active { background: transparent; }
  .ui-button:focus-visible { outline: 2px solid var(--focus-border); outline-offset: 2px; }
  /* Layout-only adapter over actual dohwi-ui Table components. */
  .usage-table-scroll { width: 100%; max-width: 100%; min-width: 0; overflow: auto; overscroll-behavior: contain; border-radius: var(--radius); }
  .usage-table-scroll.breakdown-table-wrap { flex: 1 1 auto; min-height: 0; height: 100%; overflow: auto; }
  .usage-table-scroll.table-responsive { height: clamp(280px, 45vh, 440px); max-height: 520px; }
  .usage-table-scroll .ui-table { table-layout: fixed; font-size: .8125rem; }
  .usage-table-scroll .ui-table-head { background: var(--surface-toolbar); position: sticky; top: 0; z-index: 2; }
  /* Every column (header + value) is centered; digits stay aligned via tabular-nums. */
  .usage-table-scroll .ui-table-head, .usage-table-scroll .ui-table-cell { text-align: center; vertical-align: middle; font-variant-numeric: tabular-nums; }
  .usage-table-scroll .ui-table-head.text-right, .usage-table-scroll .ui-table-cell.text-right, .usage-table-scroll .ui-table-cell.num-cell { text-align: center; }
  .usage-table-scroll .ui-table-cell .badge { margin-inline: auto; }
  /* Quiet table: no outer box, no header fill; hairlines only between rows. */
  .usage-table-scroll .ui-table { border: 0; border-radius: 0; }
  .usage-table-scroll .ui-table-head { background: var(--bg-card); color: var(--text-muted); font-size: .75rem; font-weight: 600; border-bottom: 1px solid var(--border-color); padding: 8px 16px; }
  .usage-table-scroll .ui-table-cell { padding: 8px 16px; border-bottom: 1px solid var(--border-subtle); }
  .usage-table-scroll .ui-table-row:last-child > .ui-table-cell { border-bottom: 0; }
  @media (hover: hover) { .usage-table-scroll .ui-table-body .ui-table-row:hover { background: var(--surface-hover); } }
  .usage-table-scroll .ui-table-cell.table-empty { text-align: center; }
  @media (hover: hover) { .usage-table-scroll .ui-table-body .ui-table-row:has(.table-empty):hover { background: transparent; } }

  /* KPI Semantic Cards: centered metrics, balanced typography, and responsive stability */
  .kpi-group-head {
    justify-content: center;
    text-align: center;
  }
  .kpi-group-title-wrap {
    justify-content: center;
  }
  .kpi-metric-row {
    align-items: center;
    text-align: center;
  }
  .kpi-metric-label-wrap {
    align-items: center;
    text-align: center;
    justify-content: center;
    width: 100%;
  }
  .kpi-label {
    text-align: center;
    width: 100%;
  }
  .kpi-sub {
    text-align: center;
    width: 100%;
  }
  .kpi-value-wrap {
    justify-content: center;
    text-align: center;
    width: 100%;
  }
  .kpi-value {
    text-align: center;
    width: 100%;
    font-variant-numeric: tabular-nums;
  }

  /* Responsive refinement for KPI groups */
  @media (max-width: 1099px) and (min-width: 768px) {
    .kpi-sub { display: block !important; font-size: 0.6875rem; }
  }

  /* Breakdown card flex hierarchy & containment */
  #breakdownSection { display: flex; flex-direction: column; }
  @media (min-width: 768px) {
    #breakdownSection .panel-heading-title { flex: 1 1 auto; flex-basis: auto; }
  }
  @media (max-width: 900px) and (min-width: 768px) {
    #chartCard, #breakdownSection { height: 280px; }
  }
  /* 768-1099px: title and tabs always stack (deterministic header height), so the card height variable below can be exact. */
  @media (min-width: 768px) and (max-width: 1099px) { #breakdownSection .panel-heading-title { flex: 1 1 100%; } }
  #breakdownSection .tab-pane.active,
  #breakdownSection .tab-pane.active > div {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
  }
  /* Breakdown: name column left, numeric columns right; header and value share the same alignment and padding. */
  #breakdownSection .usage-table-scroll .ui-table-head, #breakdownSection .usage-table-scroll .ui-table-cell { padding-inline: 16px; }
  #breakdownSection .usage-table-scroll .ui-table-head:first-child, #breakdownSection .usage-table-scroll .ui-table-cell:first-child { text-align: left; }
  #breakdownSection .usage-table-scroll .ui-table-head:nth-child(n+2), #breakdownSection .usage-table-scroll .ui-table-cell:nth-child(n+2) { text-align: right; }
  #breakdownSection .usage-table-scroll .ui-table-cell.table-empty { text-align: center; }
  #breakdownSection .ui-table-head:first-child { width: 40%; }
  #breakdownSection .ui-table-head:nth-child(2) { width: 20%; }
  #breakdownSection .ui-table-head:nth-child(3) { width: 20%; }
  #breakdownSection .ui-table-head:nth-child(4) { width: 20%; }
  /* Narrow cards (768-899px): tighter cell padding and wider numeric columns so '820,000' and 'Requests' are never clipped. */
  @media (min-width: 768px) and (max-width: 899px) { #breakdownSection .usage-table-scroll .ui-table-head, #breakdownSection .usage-table-scroll .ui-table-cell { padding-inline: 4px; } #breakdownSection .usage-table-scroll .ui-table-head { font-size: .72rem; } #breakdownSection .ui-table-head:first-child { width: 24%; } #breakdownSection .ui-table-head:nth-child(2) { width: 26%; } #breakdownSection .ui-table-head:nth-child(3) { width: 21%; } #breakdownSection .ui-table-head:nth-child(4) { width: 29%; } }
  #recordsTableMount .ui-table { min-width: 1100px; }
  /* Widths sum to 100%: model column is 19% so claude-3-5-sonnet-20241022 fits from 1200px up. */
  #recordsTableMount .ui-table-head:first-child { width: 14%; }
  #recordsTableMount .ui-table-head:nth-child(2) { width: 11%; }
  #recordsTableMount .ui-table-head:nth-child(3) { width: 8%; }
  #recordsTableMount .ui-table-head:nth-child(4) { width: 19%; }
  #recordsTableMount .ui-table-head:nth-child(5) { width: 9%; }
  #recordsTableMount .ui-table-head:nth-child(6), #recordsTableMount .ui-table-head:nth-child(7) { width: 8%; }
  #recordsTableMount .ui-table-head:nth-child(8) { width: 9%; }
  #recordsTableMount .ui-table-head:nth-child(9) { width: 7%; }
  #recordsTableMount .ui-table-head:nth-child(10) { width: 7%; }
  /* Desktop/tablet records table: text columns left, numeric columns right, status centered; header and value share alignment and padding. */
  @media (min-width: 768px) {
    #recordsPanel .usage-table-scroll .ui-table-head, #recordsPanel .usage-table-scroll .ui-table-cell { padding-inline: 12px; }
    #recordsPanel .usage-table-scroll :is(.ui-table-head, .ui-table-cell):nth-child(-n+4) { text-align: left; }
    #recordsPanel .usage-table-scroll :is(.ui-table-head, .ui-table-cell):nth-child(n+5):nth-child(-n+9) { text-align: right; }
    #recordsPanel .usage-table-scroll :is(.ui-table-head, .ui-table-cell):nth-child(10) { text-align: center; }
    #recordsPanel .usage-table-scroll .ui-table-cell.table-empty { text-align: center; }
  }
  @media (max-width: 1199px) and (min-width: 768px) {
    /* Tablet: endpoint/latency hidden; model column wide enough for the longest model id, narrower cell padding. */
    #recordsTableMount .ui-table { min-width: 0; }
    #recordsPanel .usage-table-scroll .ui-table-head, #recordsPanel .usage-table-scroll .ui-table-cell { padding-inline: 6px; }
    #recordsPanel .usage-table-scroll .ui-table-head { font-size: .72rem; letter-spacing: -.01em; }
    #recordsPanel .ui-table-head:first-child { width: 9%; }
    #recordsPanel .ui-table-head:nth-child(2) { width: 15%; }
    #recordsPanel .ui-table-head:nth-child(4) { width: 30%; }
    #recordsPanel .ui-table-head:nth-child(5) { width: 11%; }
    #recordsPanel .ui-table-head:nth-child(6), #recordsPanel .ui-table-head:nth-child(7) { width: 8%; }
    #recordsPanel .ui-table-head:nth-child(8) { width: 9%; }
    #recordsPanel .ui-table-head:nth-child(10) { width: 10%; }
    #recordsPanel .usage-table-scroll .ui-table-cell { font-size: .78rem; }
    #recordsPanel .ui-table-cell:nth-child(10) .badge { padding-inline: 6px; }
  }
  @media (max-width: 767px) {
    .usage-table-scroll.breakdown-table-wrap { height: 180px; flex: none; }
    #recordsTableMount .ui-table { min-width: 680px; }
    #recordsPanel .ui-table-head:nth-child(3), #recordsPanel .ui-table-cell:nth-child(3), #recordsPanel .ui-table-head:nth-child(9), #recordsPanel .ui-table-cell:nth-child(9) { display: none; }
    #recordsPanel .ui-table-head:first-child { width: 23%; }
    #recordsPanel .ui-table-head:nth-child(2) { width: 12%; }
    #recordsPanel .ui-table-head:nth-child(4) { width: 31%; }
    #recordsPanel .ui-table-head:nth-child(5), #recordsPanel .ui-table-head:nth-child(6), #recordsPanel .ui-table-head:nth-child(7) { width: 12%; }
    #recordsPanel .ui-table-head:nth-child(8) { width: 30%; }
    #recordsPanel .ui-table-head:nth-child(10) { width: 16%; }
    #recordsPanel .ui-table-head, #recordsPanel .ui-table-cell { padding: 10px 5px; }
  }
  #recordsBody .ui-table-cell:first-child { white-space: normal; overflow-wrap: anywhere; }
  /* Fixed table layout already bounds each column; a second 140px cap clipped Endpoint inside wide columns. */
  #recordsBody .ui-table-cell.cell-ellipsis, #breakdownSection .ui-table-cell.cell-ellipsis { max-width: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #recordsBody tr { cursor: pointer; }
  @media (max-width: 767px) { #breakdownSection .usage-table-scroll .ui-table-head, #breakdownSection .usage-table-scroll .ui-table-cell { padding-inline: 4px; } #recordsPanel .ui-table-head:first-child, #recordsPanel .ui-table-cell:first-child { text-align: left; } #recordsTableMount .ui-table { min-width: 0; width: 100%; table-layout: fixed; } #recordsPanel .ui-table-head:nth-child(4), #recordsPanel .ui-table-cell:nth-child(4) { text-align: left; } #recordsPanel .ui-table-head:nth-child(8), #recordsPanel .ui-table-cell:nth-child(8) { text-align: right; } #recordsPanel .ui-table-head:nth-child(10), #recordsPanel .ui-table-cell:nth-child(10) { text-align: center; } #recordsPanel .ui-table-head:first-child { width: 20%; } #recordsPanel .ui-table-head:nth-child(4) { width: 28%; } #recordsPanel .ui-table-head:nth-child(8) { width: 24%; } #recordsPanel .ui-table-head:nth-child(10) { width: 28%; } #recordsPanel .ui-table-cell:nth-child(10) .badge { padding: 2px 5px; font-size: 0.6875rem; white-space: nowrap; } }
</style>`);
html = html.replace(/(<style data-dohwi-ui="exported">)[\s\S]*?(<\/style>)/, (_, a, b) => a + '\n' + extended + '\n' + select + '\n' + motion + '\n' + b);
html = html.replace(/(<script data-dohwi-ui="exported">)[\s\S]*?(<\/script>)/, (_, a, b) => a + '\n/* dohwi-ui Table primitives: TableContainer, Table, TableHeader, TableBody, TableRow, TableHead, TableCell */\n' + js + b);
await writeFile(path.join(dir, '../internal/plugin/dashboard.html'), html);
console.log('Built actual dohwi-ui components:', js.length, 'JS bytes (self-contained, no CDN/runtime assets)');
