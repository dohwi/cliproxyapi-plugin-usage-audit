import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import { SegmentedControl, SegmentedControlItem } from './vendor/segmented-control';
import { DatePicker } from './vendor/date-picker';
import { formatDateKey } from './vendor/calendar';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './vendor/select';
import { TableContainer, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './vendor/table';

declare const state: { currentPreset: string };
declare function setPreset(value: string): void;
declare function applyFilters(): void;
// Language helpers live in the host page script (see the i18n block in dashboard.go).
declare function t(key: string, params?: Record<string, string | number>): string;
declare function uiLocale(): string;
const ALL = '__dashboard_all__';
const presetValues = ['today', 'yesterday', '7d', '30d', 'month', 'custom'];
const parse = (v: string) => v ? new Date(...v.split('-').map((s, i) => Number(s) - (i === 1 ? 1 : 0)) as [number, number, number]) : null;

// Existing query code owns the values. This adapter only bridges native form state to the
// exported dohwi-ui components; no popup, focus, calendar or radio behavior is reimplemented.
function watchValue(input: HTMLInputElement | HTMLSelectElement, render: () => void) {
  // Coalesce bursts (value set + change event + option mutations) into one render per microtask.
  let queued = false;
  const schedule = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render(); }); };
  const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!;
  Object.defineProperty(input, 'value', { configurable: true,
    get() { return descriptor.get!.call(this); },
    set(value) { descriptor.set!.call(this, value); schedule(); },
  });
  input.addEventListener('change', schedule);
  new MutationObserver(schedule).observe(input, { attributes: true, childList: true, subtree: true });
}

const presetHost = document.getElementById('presetGroup')!;
const presetRoot = createRoot(presetHost);
function renderPresets() {
  presetRoot.render(<SegmentedControl id="presetGroupControl" size="sm" fullWidth value={state.currentPreset}
    aria-label={t('period.aria')} orientation="horizontal" onValueChange={setPreset}>
    {presetValues.map(value => <SegmentedControlItem key={value} value={value} data-preset={value}
      className="preset-btn"
      aria-controls={value === 'custom' ? 'customDateWrap' : undefined}>{t('preset.' + value)}</SegmentedControlItem>)}
  </SegmentedControl>);
}
(window as any).renderDashboardPresets = renderPresets;
flushSync(renderPresets);

const from = document.getElementById('filterFromDate') as HTMLInputElement;
const to = document.getElementById('filterToDate') as HTMLInputElement;
const dateRoot = createRoot(document.getElementById('dateRangeMount')!);
function renderDate() {
  dateRoot.render(<DatePicker id="filterDateRangeTrigger" mode="range" value={{ from: parse(from.value), to: parse(to.value) }}
    disabled={from.disabled || to.disabled} aria-label={t('range.aria')} calendarLabel={t('range.pick')} placeholder={t('range.placeholder')} locale={uiLocale()}
    previousMonthLabel={t('cal.prev')} nextMonthLabel={t('cal.next')} rangeHint={t('cal.hint')}
    onValueChange={range => {
      // Atomic commit: never dispatch the old per-endpoint change handler while only one
      // endpoint has been updated. DatePicker emits only a complete, ordered range.
      from.value = formatDateKey(range.from);
      to.value = formatDateKey(range.to);
      applyFilters();
    }} />);
}
watchValue(from, renderDate); watchValue(to, renderDate);
flushSync(renderDate);

// Use the exported dohwi-ui Table primitives for all table semantics and structure.
declare function providerMark(value: string): string;
declare function modelMark(value: string): string;
function mark(brand?: string) {
  return brand ? <span aria-hidden="true" className="brand-mark" data-brand={brand} /> : null;
}
type TableCellData = { brand?: string; mobileProvider?: {brand:string; label:string} | null; text?: string; content?: React.ReactNode; time?: {full:string; mobile:string}; badge?: {text:string; className:string}; meta?: {text:string; title?:string}; className?: string; title?: string; changeKey?: string; tone?: string; label?: string; colSpan?: number };
type TableRowData = { key: string; cells: TableCellData[]; onClick?: (event: React.MouseEvent<HTMLTableRowElement>) => void; onKeyDown?: (event: React.KeyboardEvent<HTMLTableRowElement>) => void; tabIndex?: number; dataIndex?: number };
type TableViewProps = { mountId: string; tableId: string; bodyId: string; label: string; wrapperClass: string; headers: Array<{text:string; className?:string}>; rows: TableRowData[]; emptyText?: string; tableClass?: string };
const tableRoots = new Map<string, ReturnType<typeof createRoot>>();
function cellContent(cell: TableCellData) {
  if (cell.brand) return <>{mark(cell.brand)}{cell.text}</>;
  if (cell.time) return <><span className="record-time-full">{cell.time.full}</span><span className="record-time-mobile">{cell.time.mobile}</span></>;
  if (cell.badge) return <span className={cell.badge.className}>{cell.badge.text}</span>;
  if (cell.meta?.text || cell.mobileProvider) return <span className="model-cell-stack">
    <span className="cell-clamp">{cell.text ?? ''}</span>
    {cell.mobileProvider && <span className="record-provider-mobile" title={cell.mobileProvider.label}>
      {mark(cell.mobileProvider.brand)}{cell.mobileProvider.label}
    </span>}
    {cell.meta?.text && <span className="model-cell-meta" title={cell.meta.title}>{cell.meta.text}</span>}
  </span>;
  return cell.content ?? cell.text ?? ''; // cellContent(cell); title={cell.title}; flashValue(el,cell.tone,cell.label)
}
const EMPTY_ICONS: Record<string, React.ReactNode> = {
  empty: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg>,
  loading: <svg className="empty-spinner" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.55"/></svg>,
};
function EmptyState({kind, title, hint}: {kind: 'empty'|'loading'; title: string; hint?: string}) {
  return <div className={'empty-state is-' + kind} role={kind === 'loading' ? 'status' : undefined}>
    <span className="empty-state-icon">{EMPTY_ICONS[kind]}</span>
    <strong className="empty-state-title">{title}</strong>
    {hint ? <span className="empty-state-hint">{hint}</span> : null}
  </div>;
}
declare function readRecordWidths(count: number): number[] | null;
declare function saveRecordWidths(widths: number[] | null): void;
declare const RECORD_MIN_WIDTH: number, RECORD_MAX_WIDTH: number;

// Keep sizing local to the header: pointer moves must not re-render the record rows.
function RecordHeader({headers}: {headers: Header[]}) {
  const row = React.useRef<HTMLTableRowElement>(null);
  const drag = React.useRef<{id: number; x: number; start: number[]; previous: number[] | null} | null>(null);
  const [widths, setWidths] = React.useState(() => readRecordWidths(headers.length));
  const [defaults, setDefaults] = React.useState<number[]>([]);
  const measure = () => Array.from(row.current!.cells, cell => cell.getBoundingClientRect().width);
  React.useLayoutEffect(() => {
    const table = row.current!.closest('table')!;
    table.classList.toggle('has-widths', !!widths);
    if (widths) {
      table.style.setProperty('--record-width', widths.reduce((a,b) => a+b, 0) + 'px');
      return;
    }
    table.style.removeProperty('--record-width');
    // Auto-fit can redistribute columns without changing the table's outer width.
    const observer = new ResizeObserver(() => setDefaults(measure()));
    for (const cell of Array.from(row.current!.cells)) observer.observe(cell);
    return () => observer.disconnect();
  }, [widths]);

  function resize(start: number[], i: number, delta: number, save: boolean) {
    const next = start.slice();
    next[i] = Math.max(RECORD_MIN_WIDTH, Math.min(RECORD_MAX_WIDTH, start[i] + delta));
    setWidths(next);
    if (save) saveRecordWidths(next);
  }
  function reset() {
    drag.current = null;
    setWidths(null);
    saveRecordWidths(null);
  }
  return <>
    {createPortal(<button type="button" className="btn btn-sm btn-secondary" disabled={!widths} onClick={reset}>
      {t('records.resetWidths')}
    </button>, document.getElementById('recordWidthActions')!)}
    <TableRow ref={row}>{headers.map((h, i) => {
      const hint = t('records.resize', {column: h.text});
      return <TableHead key={i} className={h.className} style={{'--column-width': widths && widths[i] + 'px'} as React.CSSProperties}>
        {h.text}
        <span className="record-resizer" role="separator" tabIndex={0} aria-orientation="vertical"
          title={hint} aria-label={hint} aria-valuemin={RECORD_MIN_WIDTH} aria-valuemax={RECORD_MAX_WIDTH}
          aria-valuenow={Math.round((widths || defaults)[i] || RECORD_MIN_WIDTH)}
          onPointerDown={e => {
            if (e.button !== 0 || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {id: e.pointerId, x: e.clientX, start: measure(), previous: widths};
          }}
          onPointerMove={e => {
            const d = drag.current;
            if (d?.id === e.pointerId) resize(d.start, i, e.clientX - d.x, false);
          }}
          onPointerUp={e => {
            const d = drag.current;
            if (d?.id !== e.pointerId) return;
            drag.current = null;
            if (e.clientX === d.x) setWidths(d.previous);
            else resize(d.start, i, e.clientX - d.x, true);
          }}
          onLostPointerCapture={e => {
            if (drag.current?.id !== e.pointerId) return;
            setWidths(drag.current.previous);
            drag.current = null;
          }}
          onKeyDown={e => {
            if (drag.current || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
            e.preventDefault();
            resize(measure(), i, e.key === 'ArrowLeft' ? -16 : 16, true);
          }}/>
      </TableHead>;
    })}</TableRow>
  </>;
}
function TableView({tableId, bodyId, label, wrapperClass, headers, rows, emptyText, tableClass}: TableViewProps) {
  return <TableContainer role="region" aria-label={label} className={wrapperClass}>
    <Table id={tableId} className={tableClass}>
      <TableHeader>{tableId === 'recordsTable' ? <RecordHeader headers={headers}/> : <TableRow>{headers.map((h, i)=><TableHead key={i} className={h.className}>{h.text}</TableHead>)}</TableRow>}</TableHeader>
      <TableBody id={bodyId}>
        {rows.length ? rows.map(row=><TableRow key={row.key} tabIndex={row.tabIndex} data-index={row.dataIndex} data-row-key={row.key} onClick={row.onClick} onKeyDown={row.onKeyDown}>
          {row.cells.map((cell, i)=><TableCell key={i} colSpan={cell.colSpan} className={cell.className} title={cell.title} data-change-key={cell.changeKey}
            ref={el=>{if(el && cell.tone && typeof (window as any).flashValue==='function') (window as any).flashValue(el,cell.tone,cell.label);}}>
            {cell.className && cell.className.indexOf('cell-ellipsis')>=0 && !cell.content && !cell.time && !cell.badge && !cell.mobileProvider && !(cell.meta && cell.meta.text) ? <span className="cell-clamp">{cellContent(cell)}</span> : cellContent(cell)}
          </TableCell>)}
        </TableRow>) : <TableRow><TableCell colSpan={headers.length} className="text-muted table-empty"><EmptyState kind="empty" title={emptyText || t('empty.data')} hint={emptyText === t('empty.records') ? t('empty.records.hint') : t('empty.data.hint')}/></TableCell></TableRow>}
      </TableBody>
    </Table>
  </TableContainer>;
}
type Header = {text:string; className?:string};
// Headers, labels and loading rows depend on the active language, so they are built on demand.
function buildHeaders() {
  const AGG_HEADERS: Header[]=[{text:t('th.provider')},{text:t('th.requests'),className:'text-right'},{text:t('th.failed'),className:'text-right'},{text:t('th.tokens'),className:'text-right'}];
  const ENDPOINT_HEADERS: Header[]=[{text:t('th.endpointSource')},...AGG_HEADERS.slice(1)];
  const MODEL_HEADERS: Header[]=[{text:t('th.model')},...AGG_HEADERS.slice(1)];
  const RECORD_HEADERS: Header[]=[{text:t('th.time')},{text:t('th.provider')},{text:t('th.endpoint')},{text:t('th.model')},
    {text:t('th.fresh'),className:'text-right'},{text:t('th.cache'),className:'text-right'},
    {text:t('th.output'),className:'text-right'},{text:t('th.total'),className:'text-right'},
    {text:t('th.latency'),className:'text-right'},{text:t('th.status')}];
  return {AGG_HEADERS,ENDPOINT_HEADERS,MODEL_HEADERS,RECORD_HEADERS};
}
// Keep the loading row's column count identical to the data table. A single colspan cell
// makes browsers recalculate fixed-layout column widths when the first records arrive.
const loadingAggRows=()=>[{key:'loading',cells:[{colSpan:4,className:'text-muted table-empty',content:<EmptyState kind="loading" title={t('loading.agg')} hint={t('loading.hint')}/>}]}];
const loadingRecordRows=()=>[{key:'loading',cells:[{colSpan:10,className:'text-muted table-empty',content:<EmptyState kind="loading" title={t('loading.records')} hint={t('loading.hint')}/>}]}];
function buildTableConfigs(): TableViewProps[] {
  const {AGG_HEADERS,ENDPOINT_HEADERS,MODEL_HEADERS,RECORD_HEADERS}=buildHeaders();
  return [
    {mountId:'providerAggTableMount',tableId:'providerAggTable',bodyId:'providerAggBody',label:t('tbl.provider'),wrapperClass:'usage-table-scroll breakdown-table-wrap',headers:AGG_HEADERS,rows:loadingAggRows()},
    {mountId:'endpointAggTableMount',tableId:'endpointAggTable',bodyId:'endpointAggBody',label:t('tbl.endpoint'),wrapperClass:'usage-table-scroll breakdown-table-wrap',headers:ENDPOINT_HEADERS,rows:loadingAggRows()},
    {mountId:'modelAggTableMount',tableId:'modelAggTable',bodyId:'modelAggBody',label:t('tbl.model'),wrapperClass:'usage-table-scroll breakdown-table-wrap',headers:MODEL_HEADERS,rows:loadingAggRows()},
    {mountId:'apiKeyAggTableMount',tableId:'apiKeyAggTable',bodyId:'apiKeyAggBody',label:t('tbl.apiKey'),wrapperClass:'usage-table-scroll breakdown-table-wrap',headers:[{text:t('th.apiKey')},...AGG_HEADERS.slice(1)],rows:loadingAggRows()},
    {mountId:'recordsTableMount',tableId:'recordsTable',bodyId:'recordsBody',label:t('tbl.records'),wrapperClass:'usage-table-scroll table-responsive',headers:RECORD_HEADERS,rows:loadingRecordRows(),tableClass:'records-table'},
  ];
}
let tableConfigs: TableViewProps[] = buildTableConfigs();
// Latest rows per table, so a language switch can re-render headers without refetching.
const latestRows = new Map<string, {rows: TableRowData[]; emptyText?: string}>();
for (const config of tableConfigs) {
  const mount=document.getElementById(config.mountId);
  if(!mount) continue;
  const root=createRoot(mount); tableRoots.set(config.mountId,root);
  flushSync(()=>root.render(<TableView {...config}/>));
}
(window as any).renderDohwiTable = (mountId:string, rows:TableRowData[], emptyText?:string) => {
  const root=tableRoots.get(mountId), config=tableConfigs.find(item=>item.mountId===mountId);
  latestRows.set(mountId,{rows,emptyText});
  if(root && config) flushSync(()=>root.render(<TableView {...config} rows={rows} emptyText={emptyText}/>));
};
(window as any).dohwiTableHeaders=buildHeaders();
for(const update of (window as any).pendingDohwiTableUpdates||[]) (window as any).renderDohwiTable(update[0],update[1],update[2]);
(window as any).pendingDohwiTableUpdates=[];
// Re-render everything this bundle owns after the language changed.
(window as any).renderDashboardLanguage = () => {
  tableConfigs = buildTableConfigs();
  (window as any).dohwiTableHeaders=buildHeaders();
  for (const config of tableConfigs) {
    const root=tableRoots.get(config.mountId); if(!root) continue;
    const latest=latestRows.get(config.mountId);
    flushSync(()=>root.render(<TableView {...config} rows={latest ? latest.rows : config.rows} emptyText={latest?.emptyText}/>));
  }
  renderPresets();
  renderDate();
};
for(const update of (window as any).pendingDohwiTableUpdates||[]) (window as any).renderDohwiTable(update[0],update[1],update[2]);
(window as any).pendingDohwiTableUpdates=[];

// The host overlays its controls even when the page is scrolled.
const clearTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dashboard-top-offset'));
for (const select of document.querySelectorAll<HTMLSelectElement>('.compact-select-wrap > select')) {
  const optionMark = select.id === 'filterProvider' ? providerMark : select.id === 'filterModel' ? modelMark : null;
  select.hidden = true;
  select.tabIndex = -1;
  const mount = document.createElement('div');
  mount.className = 'dashboard-select-mount';
  select.parentElement!.appendChild(mount);
  const root = createRoot(mount);
  function FilterSelect() {
    const trigger = React.useRef<HTMLButtonElement>(null);
    const [gap, setGap] = React.useState(4);
    // Popper flips for collisions but does not detach from a trigger scrolled
    // under the console toolbar. Reserve that missing space without scrolling.
    function position(open: boolean) {
      if (open && trigger.current) setGap(Math.max(4, clearTop - trigger.current.getBoundingClientRect().bottom));
    }
    return <Select value={select.value || ALL} disabled={select.disabled} onOpenChange={position} onValueChange={value => {
      select.value = value === ALL ? '' : value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }}>
      <SelectTrigger ref={trigger} id={select.id + 'Trigger'} className="compact-select" aria-label={select.getAttribute('aria-label')!} title={select.title}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent sideOffset={gap} collisionPadding={{ top: clearTop, right: 16, bottom: 8, left: 16 }}>
        {Array.from(select.options).map(option => <SelectItem key={option.value || ALL} value={option.value || ALL} disabled={option.disabled}>
          {mark(optionMark?.(option.value))}{option.textContent}
        </SelectItem>)}
      </SelectContent>
    </Select>;
  }
  function render() { root.render(<FilterSelect />); }
  watchValue(select, render);
  document.querySelector(`label[for="${select.id}"]`)?.setAttribute('for', select.id + 'Trigger');
  flushSync(render);
}
