'use strict';

const icons = {
  pulse: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chart: '<path d="M3 3v18h18M8 16v-3m5 3V8m5 8V5"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  machine: '<path d="M3 20h18M4 20v-9l6-3v4l6-3v11m0-6h4v6M7 16h1m3 0h1M17 9V4h3l1 10"/>',
  box: '<path d="m12 3 8.5 4.8v8.4L12 21l-8.5-4.8V7.8L12 3Z"/><path d="M3.5 8 12 13l8.5-5M12 13v8M8 5.3l8.5 4.8"/>',
  oven: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M8 5.5h.01M11 5.5h.01"/><rect x="7.5" y="11" width="9" height="6.5" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  speed: '<path d="M5 18a9 9 0 1 1 14 0M12 14l4-5m-10 5h1m5-8v1m5 7h1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
  play: '<path d="M8 5.5v13l11-6.5Z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  switch: '<path d="M4 8h15l-3-3m4 11H5l3 3M16 11l3-3M8 13l-3 3"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  edit: '<path d="m4 20 4.5-.9L20 7.6 16.4 4 4.9 15.5 4 20Zm9.8-13.4 3.6 3.6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  log: '<path d="M8 4H5v16h14V4h-3M9 8h6m-6 4h6m-6 4h4"/><rect x="8" y="3" width="8" height="3" rx="1"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 1 1 0 6m1 3a4 4 0 0 1 4 4v2"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M16 11h4v10M8 7h1m3 0h1M8 11h1m3 0h1M8 15h1m3 0h1"/>',
  print: '<path d="M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  timeline: '<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="12" height="4" rx="1"/><rect x="3" y="16" width="15" height="4" rx="1"/>',
  tv: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>',
  pivot: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18M15 9v12"/>',
  spark: '<path d="M3 17l5-5 4 3 6-7 3 2"/>',
  alert: '<path d="M10.3 3.9 1.8 18.5A2 2 0 0 0 3.5 21.5h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  factory: '<path d="M2 20h20M4 20V9l6 4V9l6 4V4h4v16"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/>',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
}

const minute = 60_000;
const blank = '—';
const GAUGE_R = 20;
const GAUGE_C = 2 * Math.PI * GAUGE_R;
const intFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const minuteFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const pctFormat = new Intl.NumberFormat(undefined, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pctFineFormat = new Intl.NumberFormat(undefined, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
const shortDayFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
const byId = (id) => document.getElementById(id);

const isAdmin = () => currentUser?.role === 'admin';
const isRoot = () => isAdmin() && currentUser?.branchId === null;
const isRootOverview = () => isRoot();
const isBranchAdmin = () => isAdmin() && !isRoot();
const allowedAssets = () => isAdmin() ? assets : assets.filter((asset) => currentUser?.assetIds.includes(asset.id));
const currentAsset = () => allowedAssets().find((asset) => asset.id === selectedAsset);
const two = (value) => String(value).padStart(2, '0');
const serverNow = () => Date.now() + clockOffset;
const localDate = (value = serverNow()) => plant.date(value);
const localDateTime = (value) => plant.dateTime(value);

function relativeDate(date, difference) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + difference);
  return day.toISOString().slice(0, 10);
}
function displayDate(date) { return dateFormat.format(new Date(`${date}T12:00:00Z`)); }
function shortDate(date) { return shortDayFormat.format(new Date(`${date}T12:00:00Z`)); }
function displayTime(value, workday) {
  const time = timeFormat.format(value);
  return localDate(value) === workday ? time : `${smallDateFormat.format(value)} ${time}`;
}
function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}
function elapsed(start, end) { return Math.max(0, end - start); }
function clockText(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}
function percent(value, fine = false) { return value === null || value === undefined ? blank : (fine ? pctFineFormat : pctFormat).format(value); }
function mins(value) { return value === null || value === undefined ? blank : `${minuteFormat.format(value)} min`; }
function whole(value) { return value === null || value === undefined ? blank : intFormat.format(value); }
function inputKey(assetId, date) { return `${assetId}/${date}`; }
function emptyState() { return { entries: [], inputs: {}, branches: [], branch: null, options: { products: [], brands: [] } }; }
function activeFor(data, assetId) { return data.entries.find((entry) => entry.asset === assetId && entry.end === null); }
function entriesFor(data, assetId, date) { return data.entries.filter((entry) => entry.asset === assetId && entry.date === date); }
function oeeTier(value) {
  if (value === null || value === undefined) return 'tier-none';
  if (value >= 0.85) return 'tier-good';
  if (value >= 0.65) return 'tier-warn';
  return 'tier-low';
}
function singularUnit(unit) {
  const clean = String(unit || '').trim();
  if (/ies$/i.test(clean)) return `${clean.slice(0, -3)}y`;
  if (/(ches|shes|xes|ses)$/i.test(clean)) return clean.slice(0, -2);
  if (/s$/i.test(clean) && !/ss$/i.test(clean)) return clean.slice(0, -1);
  return clean || 'unit';
}
function assetCode(asset) { return asset?.code || asset?.id || ''; }

/* ── Theme Persistence ────────────────────────────────────────────── */
function applyTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = resolved;
  const btn = byId('theme-toggle');
  if (btn) {
    btn.innerHTML = icon(resolved === 'dark' ? 'sun' : 'moon');
    btn.setAttribute('aria-label', resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  }
  try { localStorage.setItem('oee_theme', resolved); } catch { /* ignore storage restrictions */ }
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('oee_theme'); } catch { /* ignore */ }
  applyTheme(saved === 'dark' ? 'dark' : 'light');
}

/* ── OEE Calculation Engine ───────────────────────────────────────── */
function getStats(asset, date, now, entries = entriesFor(state, asset.id, date)) {
  const saved = state.inputs[inputKey(asset.id, date)] ?? {};
  const productRuns = Array.isArray(saved.productRuns) ? saved.productRuns : null;
  const legacy = !productRuns;
  const sumRuns = (key) => productRuns?.some((item) => item[key] !== null && item[key] !== undefined)
    ? productRuns.reduce((sum, item) => sum + (item[key] ?? 0), 0) : null;
  const plannedMinutes = productRuns ? sumRuns('plannedMinutes') : (saved.plannedMinutes ?? null);
  const plannedQuantity = productRuns ? sumRuns('plannedQuantity') : (saved.plannedQuantity ?? null);
  const total = productRuns ? sumRuns('total') : (saved.total ?? null);
  const rejected = productRuns ? sumRuns('rejected') : (saved.rejected ?? null);
  let plannedDowntimeMs = 0;
  let unplannedDowntimeMs = 0;
  for (const entry of entries) {
    const duration = elapsed(entry.start, entry.end ?? now);
    if (entry.type === 'production') continue;
    if (entry.inside) plannedDowntimeMs += duration;
    else unplannedDowntimeMs += duration;
  }
  const plannedDowntime = plannedDowntimeMs / minute;
  const unplannedDowntime = unplannedDowntimeMs / minute;
  const downtime = plannedDowntime + unplannedDowntime;
  const run = plannedMinutes === null ? null : Math.max(0, plannedMinutes - downtime);
  const remaining = plannedMinutes === null ? null : plannedMinutes - run - downtime;
  const available = plannedMinutes > 0 ? run / plannedMinutes : null;
  const idealTimeMinutes = productRuns
    ? productRuns.reduce((sum, productRun) => sum + ((productRun.total ?? 0) * productRun.idealCycleSeconds / 60), 0)
    : null;
  const theoretical = legacy && saved.standard > 0 && run > 0
    ? (asset.group === 'Oven' ? run / saved.standard : run * saved.standard / 60)
    : null;
  const performance = productRuns
    ? (run > 0 && productRuns.some((productRun) => productRun.total !== null) ? idealTimeMinutes / run : null)
    : (theoretical > 0 && total !== null ? total / theoretical : null);
  const good = total === null || rejected === null ? null : total - rejected;
  const quality = total > 0 && good !== null ? good / total : null;
  const oee = available !== null && performance !== null && quality !== null ? available * performance * quality : null;
  return {
    plannedMinutes, plannedQuantity, total, rejected, good, run,
    plannedDowntime, unplannedDowntime, downtime, remaining,
    theoretical, idealTimeMinutes, productRuns, legacy,
    available, performance, quality, oee, hasTime: entries.length > 0,
  };
}

/* ── Application State ────────────────────────────────────────────── */
let plant = plantCalendar('Asia/Colombo');
let clockOffset = 0;
let timeFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
let smallDateFormat = new Intl.DateTimeFormat(undefined, { timeZone: 'Asia/Colombo', month: 'short', day: 'numeric' });
let state = emptyState();
let currentUser = null;
let trialBannerDismissed = false;
try { trialBannerDismissed = sessionStorage.getItem('oee_trial_banner_dismissed') === '1'; } catch { /* ignore */ }
let connectionIssue = '';
let setup = false;
let syncVersion = 0;
let syncPending = 0;
let accountList = [];
let editedAccount = null;
let editedEquipment = null;
let selectedAsset = assets[0]?.id;
let selectedDate = localDate();
let view = 'equipment';
let recordView = 'log';
let rosterFilter = 'all';
let trendDays = 7;
let rootTrendDays = 7;
let paretoScope = 'window';
let paretoPhase = 'all';
let topLossPhase = 'all';
let analyticsTab = 'overview';
let analyticsRangePreset = '7';
let analyticsCustomStart = '';
let analyticsAssetFilter = '';
let analyticsBranchFilter = '';
let advViewId = 'production_overview';
let advKpiId = 'oee';
let advGranularity = 'D';
let advChartStyle = 'line';
let advSearchQuery = '';
let teepMetricId = 'utilization';
let timelineScope = 'all';
let timelineZoom = 1;
let timelinePan = 0;
let timelineSelectedSeg = null;
const treeCollapsed = new Set();
const rootTreeCollapsed = new Set();
const pivotCollapsed = new Set();
let pivotRowDim = 'hierarchy';
let pivotColDim = 'date';
let pivotMeasures = ['oee', 'good'];
let pivotIncludeTotals = true;
let lastPivotModel = null;
let sbAssetId = null;
let sbAutoCycle = false;
let sbAutoCycleTimer = null;
let analyticsCache = null;
let analyticsSignature = '';
let rootTrendsCache = null;
let rootTrendsSignature = '';
let rootAnalyticsCache = null;
let rootAnalyticsSignature = '';
let dialogContext = null;
let openedBranch = null;
let toastTimeout;
let lastToday = localDate();
let openingStop = false;
const drafts = new Map();
const draftBases = new Map();

async function api(route, body) {
  let response;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['X-OEE-Request'] = '1';
  }
  try {
    response = await fetch(route, body === undefined
      ? { headers, signal: AbortSignal.timeout(8_000) }
      : { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new Error('Unable to reach OEE Monitor. Check the connection to the host computer and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error ?? 'The server could not complete this action.');
    error.status = response.status;
    if (response.status === 401 && currentUser && route !== '/api/login') showSignedOut('Your session ended. Sign in again to continue.');
    throw error;
  }
  return data;
}

function applyClock(now, sentAt) { clockOffset = now - (sentAt + Date.now()) / 2; }

function notify(message, error = false) {
  const toast = byId('toast');
  clearTimeout(toastTimeout);
  toast.classList.toggle('error', error);
  toast.innerHTML = `${icon(error ? 'close' : 'check')}<span>${escapeHtml(message)}</span>`;
  toastTimeout = setTimeout(() => { toast.textContent = ''; }, 4200);
}

function actionButton(id, text, glyph, modifier = '', disabled = false) {
  return `<button type="button" class="button ${modifier}" id="${id}" ${disabled ? 'disabled' : ''}>${icon(glyph)}${text}</button>`;
}

function chooseDate(date) {
  if (!isAdmin() || !date || date > localDate() || !Number.isFinite(new Date(`${date}T12:00:00Z`).getTime())) {
    byId('work-date').value = selectedDate;
    return;
  }
  selectedDate = date;
  if (analyticsCustomStart && analyticsCustomStart > selectedDate) analyticsCustomStart = selectedDate;
  analyticsSignature = '';
  rootTrendsSignature = '';
  rootAnalyticsSignature = '';
  timelineSelectedSeg = null;
  render();
  syncSaved(true);
}

function setAnalyticsTab(tab) {
  analyticsTab = tab;
  render();
  if (isRootOverview()) loadRootAnalytics();
  else if (isBranchAdmin()) loadBranchAnalytics();
}

function setView(nextView, nextTab = null) {
  if (nextTab) analyticsTab = nextTab;
  if (isRootOverview()) {
    view = ['root', 'timeline', 'report'].includes(nextView) ? nextView : 'root';
  } else if (isBranchAdmin()) {
    view = ['equipment', 'timeline', 'report', 'scoreboard', 'admin'].includes(nextView) ? nextView : 'equipment';
  } else {
    view = ['equipment', 'scoreboard'].includes(nextView) ? nextView : 'equipment';
  }
  if (view === 'scoreboard' && !sbAssetId) sbAssetId = selectedAsset || allowedAssets()[0]?.id || null;
  syncAutoCycleTimer();
  render();
  if (view === 'admin' && isBranchAdmin()) loadAccounts();
  if ((view === 'report' || view === 'timeline') && isBranchAdmin()) loadBranchAnalytics();
  if (isRootOverview()) {
    if (view === 'root') { loadRootTrends(); loadRootAnalytics(); }
    if (view === 'timeline' || view === 'report') loadRootAnalytics();
  }
}

/* ── Equipment Roster ─────────────────────────────────────────────── */
function renderRoster(now = serverNow()) {
  const branchAdmin = isBranchAdmin();
  byId('roster-search-wrap').hidden = !branchAdmin;
  byId('roster-filters').hidden = !branchAdmin;
  const query = branchAdmin ? byId('equipment-search').value.trim().toLowerCase() : '';
  const activeFilter = branchAdmin ? rosterFilter : 'all';
  const available = allowedAssets();
  const filtered = available.filter((asset) => {
    const matchesText = !query || `${asset.name} ${assetCode(asset)} ${asset.id} ${asset.group}`.toLowerCase().includes(query);
    if (!matchesText) return false;
    if (activeFilter === 'active') return Boolean(activeFor(state, asset.id));
    if (activeFilter === 'idle') return !activeFor(state, asset.id);
    return true;
  });
  const list = byId('equipment-list');
  const scroll = list.scrollTop;

  const groups = new Map();
  for (const item of filtered) {
    const key = item.group || 'Machines';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const groupRows = (label, entries) => `
    <div class="group-title"><span>${escapeHtml(label)}</span><span>${entries.length}</span></div>
    ${entries.map((item) => {
      const active = activeFor(state, item.id);
      const status = active?.type === 'production' ? 'running' : active ? 'activity' : 'idle';
      const liveElapsed = active ? clockText(elapsed(active.start, now)) : '';
      return `<button type="button" class="asset-row" data-asset="${escapeHtml(item.id)}" aria-pressed="${item.id === selectedAsset}">
        <span class="asset-glyph">${icon(item.icon)}</span>
        <span class="asset-info">
          <span class="asset-name">${escapeHtml(item.name)}</span>
          <span class="asset-sub">
            <span class="asset-code">${escapeHtml(assetCode(item))}</span>
            ${active ? `<span class="asset-live-tag ${status === 'activity' ? 'activity' : ''}" data-roster-clock="${escapeHtml(item.id)}">${liveElapsed}</span>` : ''}
          </span>
        </span>
        <span class="dot ${status}" aria-hidden="true"></span>
        <span class="sr-only">${status === 'running' ? 'Running' : status === 'activity' ? 'Activity active' : 'Idle'}</span>
      </button>`;
    }).join('')}`;

  byId('equipment-count').textContent = (query || activeFilter !== 'all') ? `${filtered.length} / ${available.length}` : available.length;
  if (branchAdmin) {
    byId('roster-filters').querySelectorAll('[data-status-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.statusFilter === rosterFilter));
    });
  }
  list.innerHTML = filtered.length
    ? [...groups.entries()].map(([label, entries]) => groupRows(label, entries)).join('')
    : '<p class="roster-empty">No equipment assigned.</p>';
  list.scrollTop = scroll;
}

/* ── Selected Equipment Device Card ───────────────────────────────── */
function renderDevice(asset, now) {
  if (!asset) {
    byId('device').innerHTML = '<div class="empty"><strong>No equipment assigned</strong><p>Ask your administrator to assign equipment or add machines under Administration.</p></div>';
    return;
  }
  const active = activeFor(state, asset.id);
  const onDate = active?.date === selectedDate;
  const pendingActivity = active?.initialType === 'pending';
  const kind = active?.type === 'production' ? 'running' : active ? 'activity' : 'idle';
  const status = !active ? 'Idle' : pendingActivity ? 'Timer active' : active.type === 'production' ? 'Running production' : activities[active.type]?.shortLabel ?? 'Activity active';
  const locked = Boolean(connectionIssue);
  let actions;
  let note = 'Press Start timer to begin recording immediately.';
  if (active && !onDate && isBranchAdmin()) {
    note = `Active timer started on ${displayDate(active.date)}.`;
    actions = actionButton('view-active', 'View active timer', 'right', 'primary');
  } else if (active) {
    note = pendingActivity
      ? `Started ${displayTime(active.start, selectedDate)} · Choose the completed activity when you stop.`
      : `Started ${displayTime(active.start, selectedDate)} · ${active.type === 'production' ? 'Production run' : active.inside ? 'Planned downtime' : 'Unplanned downtime'}`;
    actions = actionButton('stop-timer', 'Stop timer', 'stop', 'stop', locked)
      + (isBranchAdmin() ? actionButton('switch-timer', 'Switch activity', 'switch', '', locked) : '');
  } else if (isBranchAdmin() && selectedDate !== localDate(now)) {
    note = `Historical record for ${displayDate(selectedDate)}.`;
    actions = actionButton('add-past', 'Add time entry', 'plus', 'primary', locked);
  } else {
    actions = actionButton('start-activity', 'Start timer', 'play', 'primary', locked);
  }

  const andonCls = active ? OeeModules.classifyLocalEntry(active.type, active.inside) : { state: 'idle' };
  const andonText = !active
    ? 'Idle — Ready to Start'
    : pendingActivity
      ? 'Timer Active — Select Reason on Stop'
      : active.type === 'production'
        ? 'Running Normally'
        : andonCls.state === 'down'
          ? `Down: ${activities[active.type]?.label ?? active.type}`
          : andonCls.state === 'changeover'
            ? `Changeover: ${activities[active.type]?.label ?? active.type}`
            : `Planned Stop: ${activities[active.type]?.label ?? active.type}`;

  byId('device').innerHTML = `
    <div class="device-andon-strip state-${andonCls.state}">
      <span class="andon-strip-left">${escapeHtml(andonText)}</span>
      <span class="andon-strip-right">
        <span id="device-andon-clock">${active ? OeeModules.hmsShort(elapsed(active.start, now)) : '0:00'}</span>
        <button type="button" class="andon-strip-btn" id="open-device-scoreboard">Scoreboard TV</button>
      </span>
    </div>
    <div class="device-header">
      <div class="device-identity">
        <span class="asset-glyph device-glyph">${icon(asset.icon)}</span>
        <div>
          <h2>${escapeHtml(asset.name)}</h2>
          <div class="device-meta">
            <span class="meta-chip mono">${escapeHtml(assetCode(asset))}</span>
            <span class="meta-chip">${escapeHtml(asset.group)}</span>
            <span>Output: ${escapeHtml(asset.unit)}</span>
          </div>
        </div>
      </div>
      <span class="status ${kind}"><span class="dot" aria-hidden="true"></span>${escapeHtml(status)}</span>
    </div>
    <div class="timer-well ${active ? (kind === 'running' ? 'is-running' : 'is-activity') : ''}">
      <div>
        <p class="timer-label">${icon('clock')}${active ? (pendingActivity ? 'Timer in progress' : escapeHtml(activities[active.type]?.label ?? 'Active')) : 'Activity timer'}</p>
        <span class="clock" id="timer-clock">${clockText(active ? elapsed(active.start, now) : 0)}</span>
        <p class="timer-note">${escapeHtml(note)}</p>
      </div>
      <div class="timer-actions">${actions}</div>
    </div>`;
}

/* ── OEE Instrument Cards with Radial SVG Gauges ──────────────────── */
function buildMetrics() {
  const cards = [
    ['available', 'Availability', 'clock'],
    ['performance', 'Performance', 'speed'],
    ['quality', 'Quality', 'circleCheck'],
    ['oee', 'Overall OEE', 'pulse'],
  ];
  byId('metrics').innerHTML = cards.map(([key, label, glyph]) => `
    <div class="panel metric ${key === 'oee' ? 'overall' : ''}">
      <span class="metric-label">${icon(glyph)}${label}</span>
      <strong class="metric-value" id="metric-${key}">—</strong>
      <div class="metric-gauge" aria-hidden="true">
        <svg viewBox="0 0 50 50">
          <circle class="gauge-track" cx="25" cy="25" r="${GAUGE_R}"/>
          <circle class="gauge-fill tier-none" id="gauge-${key}" cx="25" cy="25" r="${GAUGE_R}"
            stroke-dasharray="${GAUGE_C.toFixed(2)}" stroke-dashoffset="${GAUGE_C.toFixed(2)}"
            transform="rotate(-90 25 25)"/>
        </svg>
      </div>
      <span class="metric-note" id="note-${key}"></span>
    </div>`).join('');
}

function updateMetrics(asset, stats) {
  for (const key of ['available', 'performance', 'quality', 'oee']) {
    const val = stats[key];
    byId(`metric-${key}`).textContent = percent(val, true);
    const ring = byId(`gauge-${key}`);
    if (ring) {
      const clamped = val === null ? 0 : Math.max(0, Math.min(1, val));
      ring.setAttribute('stroke-dashoffset', (GAUGE_C * (1 - clamped)).toFixed(2));
      ring.setAttribute('class', `gauge-fill ${oeeTier(val)}`);
    }
  }
  byId('note-available').textContent = stats.plannedMinutes > 0
    ? `${mins(stats.plannedMinutes)} planned − ${mins(stats.downtime)} downtime`
    : 'Set planned production time';
  byId('note-performance').textContent = stats.productRuns
    ? stats.run === 0 ? 'Requires production run time' : `${mins(stats.idealTimeMinutes)} ideal / ${mins(stats.run)} run (${stats.productRuns.length} ${stats.productRuns.length === 1 ? 'run' : 'runs'})`
    : stats.legacy ? 'Enter product runs & ideal cycle times' : 'Requires production inputs';
  byId('note-quality').textContent = stats.good === null
    ? 'Enter total & rejected output'
    : stats.total === 0 ? 'Requires output above zero' : `${whole(stats.good)} good / ${whole(stats.total)} ${asset.unit}`;
  byId('note-oee').textContent = stats.oee === null
    ? 'Requires all three factors'
    : stats.oee >= 0.85 ? 'World-class target (≥85%)' : stats.oee >= 0.65 ? 'Standard range (65–84%)' : 'Needs attention (<65%)';
}

/* ── Visual Shift Timeline Strip (View-Only) ──────────────────────── */
function renderShiftTimeline(entries, now) {
  if (!entries.length) return '';
  const chronological = [...entries].sort((a, b) => a.start - b.start);
  const startMs = chronological[0].start;
  const endMs = Math.max(startMs + minute, ...chronological.map((e) => e.end ?? now));
  const totalSpan = endMs - startMs;
  const midMs = Math.round(startMs + totalSpan / 2);

  const pieces = [];
  let cursor = startMs;
  for (const entry of chronological) {
    if (entry.start > cursor + minute) {
      const gapPct = ((entry.start - cursor) / totalSpan) * 100;
      pieces.push(`<div class="timeline-gap" style="width:${gapPct.toFixed(2)}%" title="Unlogged gap (${mins((entry.start - cursor) / minute)})"></div>`);
    }
    const segEnd = entry.end ?? now;
    const durMs = elapsed(entry.start, segEnd);
    const widthPct = Math.max(0.8, (durMs / totalSpan) * 100);
    const st = OeeModules.classifyLocalEntry(entry.type, entry.inside).state;
    const bgMap = { running: 'var(--state-run)', down: 'var(--state-down)', changeover: 'var(--state-changeover)', planned: 'var(--state-planned)' };
    const label = activities[entry.type]?.label ?? entry.type;
    const tip = `${label} · ${displayTime(entry.start, selectedDate)} – ${entry.end === null ? 'In progress' : displayTime(entry.end, selectedDate)} (${clockText(durMs)})`;
    pieces.push(`<div class="timeline-seg ${entry.end === null ? 'is-active' : ''}" style="width:${widthPct.toFixed(2)}%;background:${bgMap[st] ?? 'var(--state-planned)'}" title="${escapeHtml(tip)}" role="img" aria-label="${escapeHtml(tip)}"></div>`);
    cursor = Math.max(cursor, segEnd);
  }

  return `
    <div class="shift-timeline-wrap">
      <div class="timeline-head">
        <h3>Shift activity timeline</h3>
        <div class="timeline-legend">
          <span class="legend-item"><span class="legend-swatch state-run"></span>Running</span>
          <span class="legend-item"><span class="legend-swatch state-down"></span>Down</span>
          <span class="legend-item"><span class="legend-swatch state-changeover"></span>Changeover</span>
          <span class="legend-item"><span class="legend-swatch state-planned"></span>Planned stop</span>
        </div>
      </div>
      <div class="timeline-track">${pieces.join('')}</div>
      <div class="timeline-ticks">
        <span>${escapeHtml(displayTime(startMs, selectedDate))}</span>
        <span>${escapeHtml(displayTime(midMs, selectedDate))}</span>
        <span>${escapeHtml(displayTime(endMs, selectedDate))}</span>
      </div>
    </div>`;
}

/* ── Time Log & Operator Shift View ───────────────────────────────── */
function entryInfoHtml(entry) {
  const lines = [];
  if (entry.startedBy) lines.push(`<span class="info-line">Started: <strong>${escapeHtml(entry.startedBy)}</strong></span>`);
  if (entry.stoppedBy) {
    lines.push(`<span class="info-line">Stopped: <strong>${escapeHtml(entry.stoppedBy)}</strong></span>`);
  } else if (entry.end === null) {
    lines.push('<span class="info-line">Stopped: <span class="info-muted">Running</span></span>');
  }
  if (entry.editedBy) {
    const verb = (entry.startedBy || entry.stoppedBy) ? 'Edited' : 'Added';
    lines.push(`<span class="info-line">${verb}: <strong>${escapeHtml(entry.editedBy)}</strong></span>`);
  }
  return lines.length ? lines.join('') : '<span class="info-muted">—</span>';
}

function logRows(entries, now, editable = true) {
  return entries.map((entry) => {
    const original = entry.initialType && entry.initialType !== 'pending' && entry.initialType !== entry.type
      ? `Started as ${activities[entry.initialType]?.label ?? entry.initialType}` : '';
    const classification = entry.type === 'production' ? 'Production time' : entry.inside ? 'Planned downtime' : 'Unplanned downtime';
    const badgeClass = entry.type === 'production' ? '' : entry.inside ? 'planned' : 'out';
    return `
      <tr>
        <td>
          <span class="row-main">${escapeHtml(activities[entry.type]?.label ?? entry.type)}</span>
          ${original ? `<span class="row-note">${escapeHtml(original)}</span>` : ''}
          ${entry.notes ? `<span class="row-note">${escapeHtml(entry.notes)}</span>` : ''}
        </td>
        <td class="time-cell" data-label="Started">${escapeHtml(displayTime(entry.start, selectedDate))}</td>
        <td class="time-cell" data-label="Ended">${entry.end === null ? 'In progress' : escapeHtml(displayTime(entry.end, selectedDate))}</td>
        <td class="time-cell" data-label="Duration" ${entry.end === null ? 'id="active-log-time"' : ''}>${clockText(elapsed(entry.start, entry.end ?? now))}</td>
        <td class="class-cell" data-label="Classification"><span class="plan-label ${badgeClass}">${classification}</span></td>
        <td class="info-cell" data-label="Info">${entryInfoHtml(entry)}</td>
        ${editable ? `<td class="action-cell">${entry.end === null ? '' : `<button type="button" class="icon-button" data-edit="${escapeHtml(entry.id)}" aria-label="Edit ${escapeHtml(activities[entry.type]?.label ?? 'entry')}" title="Edit entry" ${connectionIssue ? 'disabled' : ''}>${icon('edit')}</button>`}</td>` : ''}
      </tr>`;
  }).join('');
}

function renderLog(entries, stats, now) {
  const sorted = [...entries].sort((left, right) => right.start - left.start);
  byId('record-body').innerHTML = `
    <div class="panel-title log-overview">
      <p>${entries.length ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} on ${displayDate(selectedDate)}` : displayDate(selectedDate)}</p>
      <div class="panel-actions">
        ${actionButton('export-log', 'Export CSV', 'download', 'sm', !entries.length)}
        ${actionButton('add-entry', 'Add time entry', 'plus', 'sm primary', Boolean(connectionIssue))}
      </div>
    </div>
    <div class="balance">
      <div><span>Planned production</span><strong id="log-unaccounted"></strong></div>
      <div><span>Run time</span><strong id="log-run"></strong></div>
      <div><span>Planned downtime</span><strong id="log-downtime"></strong></div>
      <div><span>Unplanned downtime</span><strong id="log-outside"></strong></div>
    </div>
    ${renderShiftTimeline(entries, now)}
    <p class="flag record-flag" id="time-flag" hidden></p>
    ${entries.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable activity time log">
      <table class="time-table">
        <thead><tr><th scope="col">Activity</th><th scope="col">Started</th><th scope="col">Ended</th><th scope="col">Duration</th><th scope="col">Classification</th><th scope="col">Info</th><th scope="col" class="edit-col">Edit</th></tr></thead>
        <tbody>${logRows(sorted, now, true)}</tbody>
      </table></div>` : `<div class="empty"><span class="empty-mark">${icon('log')}</span>
        <strong>No time entries yet</strong><p>Start a timer above or add a manual time entry for completed work.</p></div>`}`;
  updateBalance(stats);
}

function renderOperatorTargets(asset) {
  const saved = state.inputs[inputKey(asset.id, selectedDate)] ?? {};
  const runs = Array.isArray(saved.productRuns)
    ? saved.productRuns
    : (saved.plannedQuantity !== null && saved.plannedQuantity !== undefined) || (saved.plannedMinutes !== null && saved.plannedMinutes !== undefined)
      ? [{ id: 'legacy', name: '', product: '', brand: '', packSize: '', plannedMinutes: saved.plannedMinutes ?? null, plannedQuantity: saved.plannedQuantity ?? null, total: saved.total ?? null }]
      : [];
  const activeRuns = runs.filter((run) => (run.product && run.product.trim()) || (run.brand && run.brand.trim()) || (run.name && run.name.trim()) || run.plannedQuantity !== null || run.plannedMinutes !== null);
  const hasAnyTarget = activeRuns.some((r) => r.plannedQuantity !== null && r.plannedQuantity !== undefined);
  const totalQuantity = hasAnyTarget
    ? activeRuns.reduce((sum, r) => sum + (r.plannedQuantity ?? 0), 0) : null;
  const totalRemaining = hasAnyTarget
    ? activeRuns.reduce((sum, r) => {
      if (r.plannedQuantity === null || r.plannedQuantity === undefined) return sum;
      return sum + Math.max(0, r.plannedQuantity - (r.total ?? 0));
    }, 0)
    : null;

  if (!activeRuns.length) {
    byId('operator-target-body').innerHTML = `
      <div class="target-head">
        <div>
          <h2>Production target</h2>
          <p>${escapeHtml(displayDate(selectedDate))} · ${escapeHtml(asset.name)}</p>
        </div>
      </div>
      <p class="target-empty">No product or daily target has been set by the administrator for today yet.</p>`;
    return;
  }

  byId('operator-target-body').innerHTML = `
    <div class="target-head">
      <div>
        <h2>Production target</h2>
        <p>${escapeHtml(displayDate(selectedDate))} · ${activeRuns.length} scheduled ${activeRuns.length === 1 ? 'run' : 'runs'}</p>
      </div>
      <div class="target-summary-pills">
        ${totalQuantity !== null ? `<span class="target-hero-pill subtle">Total quantity <strong>${escapeHtml(whole(totalQuantity))} ${escapeHtml(asset.unit)}</strong></span>` : ''}
        ${totalRemaining !== null ? `<span class="target-hero-pill ${totalRemaining === 0 ? 'achieved' : ''}">Current target to achieve <strong>${totalRemaining === 0 ? 'Achieved' : `${escapeHtml(whole(totalRemaining))} ${escapeHtml(asset.unit)}`}</strong></span>` : ''}
      </div>
    </div>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Production target details">
      <table class="target-table">
        <thead>
          <tr>
            <th scope="col">Brand</th>
            <th scope="col">Product</th>
            <th scope="col">Size</th>
            <th scope="col" class="num">Quantity</th>
            <th scope="col" class="num">Current target to achieve</th>
          </tr>
        </thead>
        <tbody>
          ${activeRuns.map((run) => {
            const hasTarget = run.plannedQuantity !== null && run.plannedQuantity !== undefined;
            const produced = run.total !== null && run.total !== undefined ? run.total : 0;
            const remaining = hasTarget ? Math.max(0, run.plannedQuantity - produced) : null;
            const pct = hasTarget && run.plannedQuantity > 0 ? Math.min(100, Math.round((produced / run.plannedQuantity) * 100)) : null;
            const achieved = remaining === 0;
            return `<tr>
              <td data-label="Brand">${run.brand?.trim() ? `<span class="meta-chip">${escapeHtml(run.brand.trim())}</span>` : '<span class="info-muted">—</span>'}</td>
              <td class="target-product-cell" data-label="Product">
                ${run.name?.trim() ? `<span class="target-run-tag">${escapeHtml(run.name.trim())}</span>` : ''}
                <span class="row-main">${escapeHtml(run.product?.trim() || '—')}</span>
              </td>
              <td data-label="Size">${run.packSize?.trim() ? `<span class="meta-chip mono">${escapeHtml(run.packSize.trim())}</span>` : '<span class="info-muted">—</span>'}</td>
              <td class="num" data-label="Quantity">
                ${hasTarget
                  ? `<span class="target-qty-main">${escapeHtml(whole(run.plannedQuantity))} ${escapeHtml(asset.unit)}</span>${run.total !== null && run.total !== undefined ? `<span class="target-qty-sub">Produced: ${escapeHtml(whole(run.total))}</span>` : ''}`
                  : '<span class="info-muted">—</span>'}
              </td>
              <td class="num target-achieve-cell" data-label="Current target to achieve">
                ${hasTarget
                  ? `<span class="target-achieve-value ${achieved ? 'is-done' : ''}">${escapeHtml(whole(remaining))} ${escapeHtml(asset.unit)}</span>
                     ${achieved
                       ? '<span class="plan-label">Target achieved</span>'
                       : pct !== null ? `<div class="target-mini-progress"><span class="target-mini-track"><span class="target-mini-fill" style="width:${pct}%"></span></span><span class="target-mini-pct">${pct}% done</span></div>` : ''}`
                  : '<span class="info-muted">Not set</span>'}
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
}

function updateBalance(stats) {
  byId('log-run').textContent = mins(stats.run);
  byId('log-downtime').textContent = mins(stats.plannedDowntime);
  byId('log-outside').textContent = mins(stats.unplannedDowntime);
  byId('log-unaccounted').textContent = mins(stats.plannedMinutes);
  const warnings = [];
  if (stats.plannedMinutes !== null && stats.downtime > stats.plannedMinutes) {
    warnings.push(`Downtime exceeds planned production time by ${mins(stats.downtime - stats.plannedMinutes)}. Check planned minutes and entry classifications.`);
  }
  if (stats.performance !== null && stats.performance > 1.00005) {
    warnings.push('Performance is above 100%. Check the ideal cycle time, total output, and production run time.');
  }
  const warning = byId('time-flag');
  warning.hidden = warnings.length === 0;
  if (warnings.length) warning.textContent = warnings.join(' ');
}

/* ── Production Inputs (Product Runs & Scrollable Saved Options) ──── */
function blankProductRun(name = '') {
  return { id: crypto.randomUUID(), name, product: '', brand: '', packSize: '', plannedMinutes: '', idealCycleSeconds: '', plannedQuantity: '', total: '', rejected: '' };
}

function savedOptionsFor(kind) {
  const seen = new Map();
  const add = (val) => {
    const clean = typeof val === 'string' ? val.trim() : '';
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) seen.set(key, clean);
  };
  const fromServer = state.options?.[kind === 'product' ? 'products' : 'brands'] ?? [];
  for (const val of fromServer) add(val);
  const field = kind === 'product' ? 'product' : 'brand';
  for (const saved of Object.values(state.inputs ?? {})) {
    if (Array.isArray(saved?.productRuns)) {
      for (const run of saved.productRuns) add(run?.[field]);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function comboFieldHtml(fieldName, kind, label, val, placeholder, required = false) {
  return `<label class="field combo-field">
    <span>${escapeHtml(label)}</span>
    <div class="combo-wrap" data-combo-kind="${escapeHtml(kind)}">
      <input type="text" data-field="${escapeHtml(fieldName)}" data-combo-input="${escapeHtml(kind)}"
        value="${escapeHtml(val ?? '')}" placeholder="${escapeHtml(placeholder)}" maxlength="80"
        autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" ${required ? 'required' : ''}>
      <button type="button" class="combo-toggle" data-combo-toggle="${escapeHtml(kind)}"
        aria-label="Show saved ${escapeHtml(label.toLowerCase())} options" tabindex="-1">&#9662;</button>
      <div class="combo-menu" role="listbox" hidden></div>
    </div>
  </label>`;
}

function closeAllComboMenus(except = null) {
  document.querySelectorAll('.combo-wrap').forEach((wrap) => {
    if (wrap === except) return;
    const menu = wrap.querySelector('.combo-menu');
    const input = wrap.querySelector('[data-combo-input]');
    if (menu) menu.hidden = true;
    if (input) input.setAttribute('aria-expanded', 'false');
  });
}

function renderComboMenu(wrap, showAll = false) {
  const kind = wrap.dataset.comboKind;
  const input = wrap.querySelector('[data-combo-input]');
  const menu = wrap.querySelector('.combo-menu');
  if (!input || !menu) return;
  const all = savedOptionsFor(kind);
  const typed = input.value.trim();
  const typedLower = typed.toLowerCase();
  const visible = showAll || !typedLower
    ? all
    : all.filter((item) => item.toLowerCase().includes(typedLower));
  const exactExists = all.some((item) => item.toLowerCase() === typedLower);
  const items = [];
  for (const opt of visible) {
    const isMatch = opt.toLowerCase() === typedLower;
    items.push(`<button type="button" class="combo-option ${isMatch ? 'is-active' : ''}" role="option" aria-selected="${isMatch}" data-combo-pick="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`);
  }
  if (typed && !exactExists) {
    items.push(`<button type="button" class="combo-option combo-add" role="option" data-combo-add="${escapeHtml(typed)}">+ Add “${escapeHtml(typed)}” to saved ${kind}s</button>`);
  }
  if (!items.length) {
    items.push(`<div class="combo-empty">Type a ${escapeHtml(kind)} name to add it to this branch’s scrollable list.</div>`);
  }
  menu.innerHTML = items.join('');
  menu.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}

async function persistBranchOption(kind, value) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean || !isBranchAdmin()) return;
  try {
    const res = await api('/api/admin/options', { kind, value: clean });
    if (res?.options) state.options = res.options;
    notify(`${kind === 'product' ? 'Product' : 'Brand'} “${clean}” added to saved list.`);
  } catch (error) {
    notify(error.message, true);
  }
}

function openAddRunDialog() {
  if (!isBranchAdmin()) return;
  byId('add-run-form').reset();
  byId('add-run-error').hidden = true;
  byId('add-run-dialog').showModal();
  byId('new-run-name').focus();
}

function runDerivedMetrics(run) {
  const total = typeof run.total === 'number' && Number.isSafeInteger(run.total) ? run.total : null;
  const rejected = typeof run.rejected === 'number' && Number.isSafeInteger(run.rejected) ? run.rejected : null;
  const good = total !== null && rejected !== null && total >= rejected ? total - rejected : null;
  const quality = good !== null && total > 0 ? good / total : null;
  const idealMin = total !== null && typeof run.idealCycleSeconds === 'number' && run.idealCycleSeconds > 0
    ? (total * run.idealCycleSeconds) / 60 : null;
  return { good, quality, idealMin };
}

function productRunFields(asset, run, index) {
  const value = (name) => escapeHtml(run[name] ?? '');
  const field = (name, label, step = 'any', required = false, placeholder = '') => `<label class="field">${label}
    <input type="${name === 'name' || name === 'product' || name === 'brand' || name === 'packSize' ? 'text' : 'number'}"
      ${name === 'name' || name === 'product' || name === 'brand' || name === 'packSize' ? 'maxlength="80" autocomplete="off"' : `inputmode="${step === 'any' ? 'decimal' : 'numeric'}" min="0" step="${step}"`}
      data-field="${name}" value="${value(name)}" placeholder="${escapeHtml(placeholder)}" ${required ? 'required' : ''}></label>`;
  const runName = typeof run.name === 'string' ? run.name.trim() : '';
  const packagingFields = asset.group === 'Packaging'
    ? `${comboFieldHtml('brand', 'brand', 'Brand', run.brand, 'Choose or type a brand', true)}
      <label class="field">Packaging size<select data-field="packSize" required><option value="">Choose a size</option>${['100g', '200g', '400g', '1000g'].map((size) => `<option value="${size}" ${run.packSize === size ? 'selected' : ''}>${size}</option>`).join('')}</select></label>`
    : '';
  const { good, quality, idealMin } = runDerivedMetrics(run);
  return `<section class="product-run" data-run-id="${value('id')}" data-run-index="${index + 1}">
    <div class="product-run-head">
      <div class="product-run-title">
        <h3 data-run-heading>${escapeHtml(runName || `Product run ${index + 1}`)}</h3>
        ${runName ? `<span class="meta-chip" data-run-badge>Run ${index + 1}</span>` : `<span class="meta-chip" data-run-badge hidden>Run ${index + 1}</span>`}
      </div>
      <div class="run-live-badges">
        <span class="run-stat-pill">Good: <strong data-good-output>${whole(good)}</strong></span>
        <span class="run-stat-pill">Quality: <strong data-run-quality>${percent(quality)}</strong></span>
        <span class="run-stat-pill">Ideal time: <strong data-run-ideal>${mins(idealMin)}</strong></span>
        <button type="button" class="button sm danger" data-remove-product ${index === 0 ? 'disabled' : ''}>Remove</button>
      </div>
    </div>
    <div class="run-fields-grid">
      ${field('name', 'Run name', 'any', false, `e.g. Shift ${index + 1} Run`)}
      ${comboFieldHtml('product', 'product', 'Product', run.product, 'Choose or type a product', true)}
      ${packagingFields}
      ${field('plannedMinutes', 'Planned time (min)', 'any', true, 'e.g. 480')}
      ${field('idealCycleSeconds', `Ideal cycle (sec / ${escapeHtml(singularUnit(asset.unit))})`, 'any', true, 'e.g. 1.2')}
      ${field('plannedQuantity', `Target output (${escapeHtml(asset.unit)})`, '1', false, 'Daily target')}
      ${field('total', `Total output (${escapeHtml(asset.unit)})`, '1', false, 'Actual count')}
      ${field('rejected', `Rejected (${escapeHtml(asset.unit)})`, '1', false, 'Waste / scrap')}
    </div>
  </section>`;
}

function renderInputs(asset) {
  const key = inputKey(asset.id, selectedDate);
  const saved = state.inputs[key] ?? {};
  const draft = drafts.get(key);
  const values = draft ?? saved;
  const legacyRun = !Array.isArray(values.productRuns) && Object.keys(values).length ? [{
    id: 'legacy', name: '', product: 'Existing product', brand: '', packSize: '', plannedMinutes: values.plannedMinutes ?? '',
    idealCycleSeconds: values.standard ? (asset.group === 'Oven' ? values.standard * 60 : 3600 / values.standard) : '',
    plannedQuantity: values.plannedQuantity ?? '', total: values.total ?? '', rejected: values.rejected ?? '',
  }] : null;
  const runs = Array.isArray(values.productRuns) ? values.productRuns : (legacyRun ?? [blankProductRun()]);
  byId('record-body').innerHTML = `
    <div class="panel-title">
      <div>
        <h2>Product runs for ${displayDate(selectedDate)}</h2>
        <p>Add one row per product or package run. Saved products and brands appear in the scrollable selector next time you click. Targets set here display automatically in the operator view.</p>
      </div>
    </div>
    <form class="inputs-form" id="inputs-form" data-record-key="${escapeHtml(key)}">
      <div id="product-runs">${runs.map((run, index) => productRunFields(asset, run, index)).join('')}</div>
      <div class="save-row">
        <button type="button" class="button sm" id="add-product-run">${icon('plus')}Add product run</button>
        <span class="field-hint">Ideal cycle time = seconds required to produce one ${escapeHtml(singularUnit(asset.unit))}.</span>
      </div>
      <p class="form-error" id="inputs-error" role="alert" hidden></p>
      <div class="save-row">
        <button type="submit" class="button primary" ${connectionIssue ? 'disabled' : ''}>${icon('check')}Save inputs</button>
        <button type="button" class="button" id="reload-inputs" ${draft ? '' : 'hidden'}>Discard unsaved edits</button>
        <span class="field-hint" id="input-status">${draft ? 'Unsaved changes' : Object.keys(saved).length ? 'All inputs saved' : 'Leave unknown counts blank until shift end'}</span>
      </div>
    </form>`;
}

function readProductRuns(form) {
  const numeric = new Set(['plannedMinutes', 'idealCycleSeconds', 'plannedQuantity', 'total', 'rejected']);
  return [...form.querySelectorAll('.product-run')].map((row) => {
    const run = { id: row.dataset.runId };
    for (const field of row.querySelectorAll('[data-field]')) {
      run[field.dataset.field] = numeric.has(field.dataset.field) ? (Number.isNaN(field.valueAsNumber) ? null : field.valueAsNumber) : field.value;
    }
    return run;
  });
}

/* ── Interactive SVG Line & Area Trend Chart ──────────────────────── */
function renderTrendSvg(container, legendEl, series, lines, onPickDate) {
  const validDays = series.filter((pt) => lines.some((line) => line.get(pt) !== null && line.get(pt) !== undefined));
  if (!series.length || !validDays.length) {
    container.innerHTML = `<div class="empty"><span class="empty-mark">${icon('chart')}</span><strong>No OEE trend data in this window</strong><p>Record production inputs and shift activity to populate daily OEE trends.</p></div>`;
    legendEl.innerHTML = '';
    return;
  }

  const W = 680;
  const H = 225;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxY = Math.max(1, ...series.flatMap((pt) => lines.map((line) => Math.min(1.15, line.get(pt) ?? 0))));
  const xPos = (i) => padL + (series.length === 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
  const yPos = (v) => padT + innerH - (Math.max(0, Math.min(maxY, v)) / maxY) * innerH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const gridSvg = yTicks.map((t) => {
    const y = yPos(t).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
      <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${Math.round(t * 100)}%</text>`;
  }).join('');

  const targetY = yPos(0.85).toFixed(1);
  const targetSvg = `<line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="var(--ok)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4"/>
    <text x="${W - padR}" y="${Number(targetY) - 4}" text-anchor="end" font-size="9.5" fill="var(--ok-ink)" font-weight="600">85% target</text>`;

  const labelStep = series.length > 9 ? 2 : 1;
  const xLabels = series.map((pt, i) => {
    if (i % labelStep !== 0 && i !== series.length - 1) return '';
    return `<text x="${xPos(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${escapeHtml(shortDate(pt.date))}</text>`;
  }).join('');

  const uid = `grad-${Math.random().toString(36).slice(2, 8)}`;
  const pathParts = [];
  lines.forEach((line) => {
    const segments = [];
    let current = [];
    series.forEach((pt, i) => {
      const v = line.get(pt);
      if (v !== null && v !== undefined) current.push({ x: xPos(i), y: yPos(v), v, pt, i });
      else if (current.length) { segments.push(current); current = []; }
    });
    if (current.length) segments.push(current);

    for (const seg of segments) {
      if (seg.length > 1) {
        const d = seg.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        if (line.area) {
          const areaD = `${d} L${seg[seg.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${seg[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;
          pathParts.push(`<path d="${areaD}" fill="url(#${uid})"/>`);
        }
        pathParts.push(`<path d="${d}" fill="none" stroke="${line.color}" stroke-width="${line.width ?? 2}" ${line.dash ? `stroke-dasharray="${line.dash}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      for (const p of seg) {
        const isSelected = p.pt.date === selectedDate;
        pathParts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${line.primary ? (isSelected ? 5 : 3.6) : 2.6}" fill="${line.primary ? 'var(--surface)' : line.color}" stroke="${line.color}" stroke-width="${line.primary ? 2.4 : 1.5}"/>`);
      }
    }
  });

  const colWidth = series.length > 1 ? innerW / (series.length - 1) : innerW;
  const hitZones = series.map((pt, i) => {
    const cx = xPos(i);
    const x = Math.max(padL, cx - colWidth / 2);
    const w = Math.min(W - padR - x, colWidth);
    return `<rect class="chart-hit" data-idx="${i}" x="${x.toFixed(1)}" y="${padT}" width="${Math.max(8, w).toFixed(1)}" height="${innerH}" fill="transparent" style="cursor:pointer"/>`;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="OEE trend chart">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01"/>
        </linearGradient>
      </defs>
      ${gridSvg}
      ${targetSvg}
      ${pathParts.join('')}
      ${xLabels}
      ${hitZones}
    </svg>
    <div class="chart-tooltip" hidden></div>`;

  const tooltip = container.querySelector('.chart-tooltip');
  container.querySelectorAll('.chart-hit').forEach((rect) => {
    const idx = Number(rect.dataset.idx);
    const pt = series[idx];
    const show = () => {
      const rows = lines.map((line) => {
        const v = line.get(pt);
        return `<div><span class="chart-legend-dot" style="background:${line.color}"></span>${escapeHtml(line.label)}: <strong>${percent(v)}</strong></div>`;
      }).join('');
      tooltip.innerHTML = `<strong>${escapeHtml(displayDate(pt.date))}</strong>${rows}`;
      tooltip.hidden = false;
      const svgRect = container.querySelector('svg').getBoundingClientRect();
      const px = (xPos(idx) / W) * svgRect.width;
      const tipW = tooltip.offsetWidth || 165;
      const onRightHalf = idx >= Math.floor(series.length / 2);
      const preferred = onRightHalf ? px - tipW - 14 : px + 14;
      const left = Math.max(8, Math.min(svgRect.width - tipW - 8, preferred));
      tooltip.style.left = `${left}px`;
      tooltip.style.bottom = '36px';
      tooltip.style.top = 'auto';
    };
    rect.addEventListener('mouseenter', show);
    rect.addEventListener('mouseleave', () => { tooltip.hidden = true; });
    rect.addEventListener('click', () => { if (onPickDate && pt.date !== selectedDate) onPickDate(pt.date); });
  });

  legendEl.innerHTML = lines.map((line) => `<span><span class="chart-legend-dot" style="background:${line.color}"></span>${escapeHtml(line.label)}</span>`).join('');
}

/* ── Downtime Pareto Breakdown ────────────────────────────────────── */
function renderPareto(container, items) {
  if (!items || !items.length) {
    container.innerHTML = `<div class="empty"><span class="empty-mark">${icon('circleCheck')}</span><strong>Zero downtime recorded</strong><p>No non-production stop events were logged in this window.</p></div>`;
    return;
  }
  const maxMin = Math.max(...items.map((item) => item.minutes), 1);
  container.innerHTML = `
    <div class="pareto-list">
      ${items.slice(0, 7).map((item) => {
        const totalPct = (item.minutes / maxMin) * 100;
        const unplanPct = item.minutes > 0 ? (item.unplannedMinutes / item.minutes) * totalPct : 0;
        const planPct = Math.max(0, totalPct - unplanPct);
        return `<div class="pareto-item">
          <div class="pareto-top">
            <span class="pareto-name">${escapeHtml(item.label)} <span class="field-hint">(${item.count} ${item.count === 1 ? 'stop' : 'stops'})</span></span>
            <span class="pareto-meta">${mins(item.minutes)} · ${Math.round(item.share * 100)}%</span>
          </div>
          <div class="pareto-track" title="Unplanned: ${mins(item.unplannedMinutes)} | Planned: ${mins(item.plannedMinutes)}">
            ${unplanPct > 0 ? `<div class="pareto-bar-unplan" style="width:${unplanPct.toFixed(1)}%"></div>` : ''}
            ${planPct > 0 ? `<div class="pareto-bar-plan" style="width:${planPct.toFixed(1)}%"></div>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="chart-legend-row" style="margin-top:14px">
      <span><span class="legend-swatch unplan"></span> Unplanned downtime</span>
      <span><span class="legend-swatch plan"></span> Planned downtime</span>
    </div>`;
}

/* ── OEE Report & Analytics View ──────────────────────────────────── */
function syncReportFilterOptions() {
  const select = byId('report-filter');
  const previous = select.value || 'all';
  const groups = [...new Set(assets.map((a) => a.group).filter(Boolean))];
  const options = ['<option value="all">All machines</option>']
    .concat(groups.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)} lines</option>`));
  select.innerHTML = options.join('');
  select.value = groups.includes(previous) ? previous : 'all';
}

function reportAssets() {
  const filter = byId('report-filter').value;
  return filter === 'all' ? assets : assets.filter((asset) => asset.group === filter);
}

function reportValues(stats) {
  const reportNumber = (value) => value === null ? blank : minuteFormat.format(value);
  return [
    reportNumber(stats.plannedMinutes),
    reportNumber(stats.run),
    reportNumber(stats.hasTime ? stats.plannedDowntime : null),
    reportNumber(stats.hasTime ? stats.unplannedDowntime : null),
    reportNumber(stats.hasTime ? stats.downtime : null),
    percent(stats.available, true),
    percent(stats.performance, true),
    percent(stats.quality, true),
    percent(stats.oee, true),
  ];
}

function computeLocalFleetSummary(now) {
  let planned = 0; let run = 0; let perfRun = 0; let ideal = 0; let hasPerf = false;
  let qualTotal = 0; let qualGood = 0; let target = 0; let produced = 0; let rejected = 0;
  let running = 0; let downtimeAct = 0; let withOee = 0;
  for (const asset of assets) {
    const active = activeFor(state, asset.id);
    if (active) {
      if (active.type === 'production') running++;
      else downtimeAct++;
    }
    const s = getStats(asset, selectedDate, now);
    if (s.plannedMinutes !== null) { planned += s.plannedMinutes; run += s.run ?? 0; }
    if (s.run > 0 && s.performance !== null) {
      const assetIdeal = s.idealTimeMinutes ?? (s.performance * s.run);
      perfRun += s.run;
      ideal += assetIdeal;
      hasPerf = true;
    }
    if (s.total !== null && s.good !== null) { qualTotal += s.total; qualGood += s.good; }
    target += s.plannedQuantity ?? 0;
    produced += s.total ?? 0;
    rejected += s.rejected ?? 0;
    if (s.oee !== null) withOee++;
  }
  const availability = planned > 0 ? run / planned : null;
  const performance = hasPerf && perfRun > 0 ? ideal / perfRun : null;
  const quality = qualTotal > 0 ? qualGood / qualTotal : null;
  const oee = availability !== null && performance !== null && quality !== null ? availability * performance * quality : null;
  return {
    totalMachines: assets.length, running, downtimeAct, idle: Math.max(0, assets.length - running - downtimeAct),
    withOee, availability, performance, quality, oee, target, produced, good: Math.max(0, produced - rejected), rejected,
  };
}

function renderReportHeaderKpis(now) {
  const f = computeLocalFleetSummary(now);
  byId('report-kpis').innerHTML = `
    <div class="panel kpi-card hero">
      <span class="kpi-card-label">Branch Weighted OEE</span>
      <strong class="kpi-card-value">${percent(f.oee)}</strong>
      <span class="kpi-card-sub">${f.withOee} of ${f.totalMachines} machines complete</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Availability</span>
      <strong class="kpi-card-value">${percent(f.availability)}</strong>
      <span class="kpi-card-sub">Run time / planned time</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Performance</span>
      <strong class="kpi-card-value">${percent(f.performance)}</strong>
      <span class="kpi-card-sub">Ideal cycle / run time</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Quality</span>
      <strong class="kpi-card-value">${percent(f.quality)}</strong>
      <span class="kpi-card-sub">${f.produced > 0 ? `${whole(f.good)} good · ${whole(f.rejected)} waste` : 'No output recorded'}</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Daily Output</span>
      <strong class="kpi-card-value">${whole(f.produced)}</strong>
      <span class="kpi-card-sub">${f.target > 0 ? `Target: ${whole(f.target)}` : 'Units / packs produced'}</span>
    </div>`;

  byId('floor-summary-pills').innerHTML = `
    <span class="floor-pill"><span class="dot" style="background:var(--ok)"></span>${f.running} running</span>
    <span class="floor-pill"><span class="dot" style="background:var(--warn)"></span>${f.downtimeAct} stop / activity</span>
    <span class="floor-pill"><span class="dot" style="background:var(--idle)"></span>${f.idle} idle</span>`;

  byId('floor-grid').innerHTML = assets.map((asset) => {
    const active = activeFor(state, asset.id);
    const stats = getStats(asset, selectedDate, now);
    const status = active?.type === 'production' ? 'running' : active ? 'activity' : 'idle';
    const fullStatusLabel = active
      ? (active.initialType === 'pending' ? 'Timer active' : activities[active.type]?.label ?? 'Active')
      : 'Idle';
    const compactStatus = active
      ? (active.type === 'production' ? 'Run' : 'Stop')
      : 'Idle';
    const oeeCls = oeeTier(stats.oee);
    const oeeColor = oeeCls === 'tier-good' ? 'var(--ok-ink)' : oeeCls === 'tier-warn' ? 'var(--warn-ink)' : oeeCls === 'tier-low' ? 'var(--danger-ink)' : 'var(--muted)';
    return `<button type="button" class="floor-tile" data-open="${escapeHtml(asset.id)}" title="${escapeHtml(`${asset.name} — ${fullStatusLabel}`)}">
      <div class="floor-tile-top">
        <span class="floor-tile-name">${escapeHtml(asset.name)}</span>
        <span class="dot ${status}" aria-hidden="true"></span>
      </div>
      <div class="floor-tile-meta">
        <span><span class="mono">${escapeHtml(assetCode(asset))}</span> · ${escapeHtml(compactStatus)}${active ? ` <span class="mono" data-floor-clock="${escapeHtml(asset.id)}">${clockText(elapsed(active.start, now))}</span>` : ''}</span>
        <span class="floor-tile-oee" style="color:${oeeColor}">${percent(stats.oee)}</span>
      </div>
    </button>`;
  }).join('') || '<p class="roster-empty">No equipment configured in this branch.</p>';
}

function analyticsQueryString(isHq) {
  const params = new URLSearchParams();
  params.set('date', selectedDate);
  if (analyticsRangePreset === 'custom' && analyticsCustomStart && analyticsCustomStart <= selectedDate) {
    params.set('startDate', analyticsCustomStart);
  } else {
    const days = Number(analyticsRangePreset) || 7;
    params.set('days', String(days));
  }
  if (isHq) {
    if (analyticsBranchFilter) params.set('branch', analyticsBranchFilter);
  } else if (analyticsAssetFilter) {
    params.set('asset', analyticsAssetFilter);
  }
  return params.toString();
}

function activeAnalyticsData() {
  return isRootOverview() ? rootAnalyticsCache : analyticsCache;
}

function syncAnalyticsScopeSelectors() {
  const isHq = isRootOverview();
  const branchSel = byId('analytics-scope-branch');
  const assetSel = byId('analytics-scope-asset');
  if (branchSel) {
    branchSel.hidden = !isHq;
    if (isHq) {
      const branches = state.branches ?? [];
      branchSel.innerHTML = '<option value="">All branches</option>'
        + branches.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('');
      if (!branches.some((b) => b.id === analyticsBranchFilter)) analyticsBranchFilter = '';
      branchSel.value = analyticsBranchFilter;
    }
  }
  if (assetSel) {
    assetSel.hidden = isHq;
    if (!isHq) {
      assetSel.innerHTML = '<option value="">All machines</option>'
        + assets.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} (${escapeHtml(assetCode(a))})</option>`).join('');
      if (!assets.some((a) => a.id === analyticsAssetFilter)) analyticsAssetFilter = '';
      assetSel.value = analyticsAssetFilter;
    }
  }
}

function renderReportAnalyticsWidgets() {
  const data = activeAnalyticsData();
  const isHq = isRootOverview();

  byId('analytics-subnav').querySelectorAll('button[data-atab]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.atab === analyticsTab));
  });
  for (const tab of ['overview', 'advanced', 'downtime', 'teep', 'pivot']) {
    const pane = byId(`apane-${tab}`);
    if (pane) pane.hidden = analyticsTab !== tab;
  }

  byId('floor-strip-panel').hidden = isHq;
  byId('daily-results-panel').hidden = isHq;

  if (!data) {
    byId('analytics-period-label').textContent = 'Loading…';
    return;
  }

  byId('analytics-period-label').textContent = data.startDate === data.endDate
    ? displayDate(data.endDate)
    : `${shortDate(data.startDate)} – ${displayDate(data.endDate)} (${data.days}d)`;

  const scopeLabel = isHq
    ? (analyticsBranchFilter ? (state.branches ?? []).find((b) => b.id === analyticsBranchFilter)?.name || analyticsBranchFilter : 'All Branches')
    : (analyticsAssetFilter ? (assets.find((a) => a.id === analyticsAssetFilter)?.name || 'Selected Machine') : (state.branch?.name || 'All Machines'));

  if (analyticsTab === 'overview') {
    if (isHq && data.summary) {
      const s = data.summary;
      byId('report-kpis').innerHTML = `
        <div class="panel kpi-card hero">
          <span class="kpi-card-label">Enterprise Weighted OEE</span>
          <strong class="kpi-card-value">${percent(s.oee)}</strong>
          <span class="kpi-card-sub">${escapeHtml(scopeLabel)} · ${data.days}d window</span>
        </div>
        <div class="panel kpi-card">
          <span class="kpi-card-label">Availability</span>
          <strong class="kpi-card-value">${percent(s.availability)}</strong>
          <span class="kpi-card-sub">Run: ${OeeModules.hmsText(s.runMinutes)}</span>
        </div>
        <div class="panel kpi-card">
          <span class="kpi-card-label">Performance</span>
          <strong class="kpi-card-value">${percent(s.performance)}</strong>
          <span class="kpi-card-sub">Cycle loss: ${OeeModules.hmsText(s.cycleLostMinutes)}</span>
        </div>
        <div class="panel kpi-card">
          <span class="kpi-card-label">Quality</span>
          <strong class="kpi-card-value">${percent(s.quality)}</strong>
          <span class="kpi-card-sub">${whole(s.goodCount)} good · ${whole(s.rejectCount)} reject</span>
        </div>
        <div class="panel kpi-card">
          <span class="kpi-card-label">TEEP / Hidden Factory</span>
          <strong class="kpi-card-value">${percent(s.teep)}</strong>
          <span class="kpi-card-sub">Hidden: ${OeeModules.hmsText(s.hiddenFactoryMinutes)}</span>
        </div>`;
    }
    OeeModules.renderHierarchyTree({
      tbody: byId('hierarchy-rows'),
      rootNode: data.hierarchy,
      collapsedSet: treeCollapsed,
      onToggle: (nodeId) => {
        if (treeCollapsed.has(nodeId)) treeCollapsed.delete(nodeId);
        else treeCollapsed.add(nodeId);
        renderReportAnalyticsWidgets();
      },
      onOpenNode: (id, type, branchIdValue) => {
        if (isHq) {
          if (branchIdValue) openBranchDetail(branchIdValue);
        } else if (type === 'machine') {
          byId('equipment-search').value = '';
          rosterFilter = 'all';
          selectAsset(id, true);
        }
      },
    });
    OeeModules.renderKpiDashboardGrid(byId('kpi-groups-grid'), data.summary, scopeLabel, data.fleet);
  }

  if (analyticsTab === 'advanced') {
    byId('adv-granularity').querySelectorAll('button[data-gran]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.gran === advGranularity));
    });
    byId('adv-chart-style').querySelectorAll('button[data-style]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.style === advChartStyle));
    });
    OeeModules.renderAdvancedAnalytics({
      data,
      viewId: advViewId,
      selectedKpiId: advKpiId,
      granularity: advGranularity,
      chartStyle: advChartStyle,
      searchQuery: advSearchQuery,
      viewLabelEl: byId('adv-view-label'),
      viewListEl: byId('adv-view-list'),
      kpiBarEl: byId('adv-kpi-bar'),
      chartTitleEl: byId('adv-chart-title'),
      chartBoxEl: byId('adv-kpi-chart-box'),
      chartLegendEl: byId('adv-kpi-chart-legend'),
      compareNoteEl: byId('adv-compare-note'),
      onPickView: (nextId) => {
        advViewId = nextId;
        const found = OeeModules.BUILT_IN_VIEWS.find((v) => v.id === nextId);
        if (found?.kpis?.length) advKpiId = found.kpis[0].id;
        byId('adv-view-menu').hidden = true;
        byId('adv-view-trigger').setAttribute('aria-expanded', 'false');
        renderReportAnalyticsWidgets();
      },
      onPickKpi: (nextKpi) => {
        advKpiId = nextKpi;
        renderReportAnalyticsWidgets();
      },
      onPickDate: (date) => chooseDate(date),
      shortDate,
      displayDate,
    });
  }

  if (analyticsTab === 'downtime') {
    byId('pareto-scope').querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.scope === paretoScope));
    });
    byId('pareto-phase').querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.phase === paretoPhase));
    });
    byId('toploss-phase').querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lossPhase === topLossPhase));
    });

    const items = paretoScope === 'window' ? data.downtimeWindow : data.downtimeDay;
    byId('pareto-subtitle').textContent = paretoScope === 'window'
      ? `Stop causes across ${displayDate(data.startDate)} – ${displayDate(data.endDate)} (${data.days}d) with cumulative Pareto % curve.`
      : `Stop causes on ${displayDate(selectedDate)} with cumulative Pareto % curve.`;
    OeeModules.renderDualAxisPareto(byId('pareto-chart-box'), items, paretoPhase);

    byId('toploss-subtitle').textContent = `Ranked by work center & reason (${shortDate(data.startDate)} – ${shortDate(data.endDate)}) vs previous period (${shortDate(data.prevStartDate)} – ${shortDate(data.prevEndDate)}).`;
    OeeModules.renderTopLossesTable({
      tbody: byId('toploss-rows'),
      items: data.topLosses,
      phaseFilter: topLossPhase,
      isRoot: isHq,
      onOpenAsset: (assetId, branchIdValue) => {
        if (isHq) openBranchDetail(branchIdValue);
        else selectAsset(assetId, true);
      },
    });
  }

  if (analyticsTab === 'teep') {
    OeeModules.renderTeepDashboard({
      data,
      selectedMetricId: teepMetricId,
      cardsEl: byId('teep-cards-grid'),
      waterfallEl: byId('teep-waterfall-box'),
      waterfallTotalEl: byId('waterfall-total'),
      trendTitleEl: byId('teep-trend-heading'),
      chartBoxEl: byId('teep-chart-box'),
      chartLegendEl: byId('teep-chart-legend'),
      onPickMetric: (id) => {
        teepMetricId = id;
        renderReportAnalyticsWidgets();
      },
      onPickDate: (date) => chooseDate(date),
      shortDate,
      displayDate,
    });
  }

  if (analyticsTab === 'pivot') {
    byId('pivot-row-dim').value = pivotRowDim;
    byId('pivot-col-dim').value = pivotColDim;
    byId('pivot-include-totals').checked = pivotIncludeTotals;
    byId('pivot-measures').querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.checked = pivotMeasures.includes(cb.value);
    });
    lastPivotModel = OeeModules.renderPivotTable({
      container: byId('pivot-table-container'),
      pivotData: data.pivotData,
      rowDim: pivotRowDim,
      colDim: pivotColDim,
      measures: pivotMeasures,
      includeTotals: pivotIncludeTotals,
      collapsedSet: pivotCollapsed,
      onToggle: (id) => {
        if (pivotCollapsed.has(id)) pivotCollapsed.delete(id);
        else pivotCollapsed.add(id);
        renderReportAnalyticsWidgets();
      },
      isRoot: isHq,
      shortDate,
    });
  }
}

async function loadBranchAnalytics(force = false) {
  if (!isBranchAdmin()) return;
  const qs = analyticsQueryString(false);
  const sig = `${currentUser?.branchId}:${qs}:${state.entries.length}`;
  if (!force && analyticsSignature === sig && analyticsCache) {
    if (view === 'report') renderReportAnalyticsWidgets();
    if (view === 'timeline') renderTimelineView();
    return;
  }
  try {
    const data = await api(`/api/analytics?${qs}`);
    analyticsCache = data;
    analyticsSignature = sig;
    if (view === 'report') renderReportAnalyticsWidgets();
    if (view === 'timeline') renderTimelineView();
  } catch { /* fallback silently if offline */ }
}

async function loadRootAnalytics(force = false) {
  if (!isRootOverview()) return;
  const qs = analyticsQueryString(true);
  const sig = `root:${qs}:${(state.branches ?? []).length}`;
  if (!force && rootAnalyticsSignature === sig && rootAnalyticsCache) {
    if (view === 'report') renderReportAnalyticsWidgets();
    if (view === 'timeline') renderTimelineView();
    if (view === 'root') renderRootHierarchy();
    return;
  }
  try {
    const data = await api(`/api/root/analytics?${qs}`);
    rootAnalyticsCache = data;
    rootAnalyticsSignature = sig;
    if (view === 'report') renderReportAnalyticsWidgets();
    if (view === 'timeline') renderTimelineView();
    if (view === 'root') renderRootHierarchy();
  } catch { /* ignore transient offline error */ }
}

function renderReport(now) {
  syncAnalyticsScopeSelectors();
  if (isBranchAdmin()) {
    syncReportFilterOptions();
    renderReportHeaderKpis(now);
    byId('report-rows').innerHTML = reportAssets().map((asset) => {
      const stats = getStats(asset, selectedDate, now);
      const values = reportValues(stats);
      const oeeWidth = stats.oee === null ? 0 : Math.max(0, Math.min(100, stats.oee * 100));
      return `<tr data-report="${escapeHtml(asset.id)}">
        <td>
          <button type="button" class="link-button" data-open="${escapeHtml(asset.id)}">${escapeHtml(asset.name)}</button>
          <span class="row-note">${escapeHtml(assetCode(asset))} · ${escapeHtml(asset.group)}</span>
        </td>
        ${values.slice(0, 8).map((val) => `<td class="num">${val}</td>`).join('')}
        <td class="num total">
          <span class="oee-cell">
            ${stats.oee !== null ? `<span class="oee-mini-bar"><span class="${oeeTier(stats.oee)}" style="width:${oeeWidth.toFixed(0)}%"></span></span>` : ''}
            <span>${values[8]}</span>
          </span>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="10">No machines match this filter.</td></tr>';
    updateReport(now);
    renderReportAnalyticsWidgets();
    loadBranchAnalytics();
  } else if (isRootOverview()) {
    renderReportAnalyticsWidgets();
    loadRootAnalytics();
  }
}

function updateReport(now) {
  if (!isBranchAdmin()) return;
  let completed = 0;
  const shown = reportAssets();
  for (const asset of shown) {
    const stats = getStats(asset, selectedDate, now);
    if (stats.oee !== null) completed++;
    const line = document.querySelector(`[data-report="${CSS.escape(asset.id)}"]`);
    if (!line) continue;
    const values = reportValues(stats);
    for (let i = 0; i < 8; i++) {
      const cell = line.children[i + 1];
      if (cell && cell.textContent !== values[i]) cell.textContent = values[i];
    }
    const oeeCell = line.children[9];
    if (oeeCell) {
      const oeeWidth = stats.oee === null ? 0 : Math.max(0, Math.min(100, stats.oee * 100));
      oeeCell.innerHTML = `<span class="oee-cell">${stats.oee !== null ? `<span class="oee-mini-bar"><span class="${oeeTier(stats.oee)}" style="width:${oeeWidth.toFixed(0)}%"></span></span>` : ''}<span>${values[8]}</span></span>`;
    }
  }
  byId('report-summary').textContent = `${displayDate(selectedDate)} · ${completed} of ${shown.length} ${shown.length === 1 ? 'machine' : 'machines'} with a complete OEE result`;
}

/* ── Multi-Line Plant Timeline View (Screenshot 3) ────────────────── */
function renderTimelineView() {
  const isHq = isRootOverview();
  const data = activeAnalyticsData();
  const filterSel = byId('timeline-scope-filter');
  if (filterSel) {
    if (isHq) {
      const branches = state.branches ?? [];
      filterSel.innerHTML = '<option value="all">All branches</option>'
        + branches.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join('');
      if (timelineScope !== 'all' && !branches.some((b) => b.id === timelineScope)) timelineScope = 'all';
    } else {
      const groups = [...new Set(assets.map((a) => a.group).filter(Boolean))];
      filterSel.innerHTML = '<option value="all">All lines</option>'
        + groups.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)} lines</option>`).join('');
      if (timelineScope !== 'all' && !groups.includes(timelineScope)) timelineScope = 'all';
    }
    filterSel.value = timelineScope;
  }

  byId('plant-timeline-heading').textContent = `Synchronized Line Timeline — ${displayDate(selectedDate)}`;
  if (!data?.timeline) {
    byId('plant-timeline-canvas').innerHTML = '<div class="empty"><strong>Loading plant timeline…</strong></div>';
    if (isHq) loadRootAnalytics();
    else loadBranchAnalytics();
    return;
  }

  OeeModules.renderPlantTimeline({
    container: byId('plant-timeline-canvas'),
    inspectorEl: byId('timeline-inspector'),
    windowLabelEl: byId('plant-timeline-window'),
    timeline: data.timeline,
    zoom: timelineZoom,
    pan: timelinePan,
    scopeFilter: timelineScope,
    selectedSegId: timelineSelectedSeg,
    isRoot: isHq,
    timeFormat,
    shortDate,
    onSelectSeg: (segId) => {
      timelineSelectedSeg = timelineSelectedSeg === segId ? null : segId;
      renderTimelineView();
    },
    onOpenAsset: (assetId, branchIdValue) => {
      if (isHq) openBranchDetail(branchIdValue);
      else selectAsset(assetId, true);
    },
  });
}

/* ── Shop-Floor Andon Scoreboard TV View (Screenshots 1 & 2) ──────── */
function syncAutoCycleTimer() {
  if (sbAutoCycleTimer) { clearInterval(sbAutoCycleTimer); sbAutoCycleTimer = null; }
  if (view === 'scoreboard' && sbAutoCycle && allowedAssets().length > 1) {
    sbAutoCycleTimer = setInterval(() => {
      const list = allowedAssets();
      if (list.length <= 1) return;
      const idx = list.findIndex((a) => a.id === sbAssetId);
      sbAssetId = list[(idx + 1) % list.length].id;
      selectedAsset = sbAssetId;
      renderScoreboard(serverNow());
    }, 15_000);
  }
}

function renderScoreboard(now = serverNow()) {
  const list = allowedAssets();
  if (!sbAssetId || !list.some((a) => a.id === sbAssetId)) {
    sbAssetId = currentAsset()?.id || list[0]?.id || null;
  }
  const select = byId('sb-machine');
  if (select) {
    select.innerHTML = list.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} (${escapeHtml(assetCode(a))})</option>`).join('');
    if (sbAssetId) select.value = sbAssetId;
  }
  const cycleCb = byId('sb-autocycle');
  if (cycleCb) {
    cycleCb.checked = sbAutoCycle;
    cycleCb.disabled = list.length <= 1;
  }

  const asset = list.find((a) => a.id === sbAssetId) ?? null;
  if (asset) selectedAsset = asset.id;

  const active = asset ? activeFor(state, asset.id) : null;
  const entries = asset ? entriesFor(state, asset.id, selectedDate) : [];
  const stats = asset ? getStats(asset, selectedDate, now, entries) : {};
  const saved = asset ? (state.inputs[inputKey(asset.id, selectedDate)] ?? {}) : {};
  const runs = Array.isArray(saved.productRuns) ? saved.productRuns : [];

  const quickEl = byId('sb-quick-actions');
  if (quickEl && asset) {
    const locked = Boolean(connectionIssue);
    if (active) {
      quickEl.innerHTML = actionButton('sb-stop-timer', 'Stop timer', 'stop', 'sm stop', locked)
        + (isBranchAdmin() ? actionButton('sb-switch-timer', 'Switch activity', 'switch', 'sm', locked) : '');
    } else if (selectedDate === localDate(now)) {
      quickEl.innerHTML = actionButton('sb-start-timer', 'Start timer', 'play', 'sm primary', locked);
    } else {
      quickEl.innerHTML = '';
    }
  }

  OeeModules.renderAndonScoreboard(byId('andon-bezel'), {
    asset,
    active,
    stats,
    entries,
    runs,
    now,
    isBranchAdmin: isBranchAdmin(),
    activitiesCatalog: activities,
    timeFormat,
    clockText,
  });
}

/* ── Main Admin Multi-Branch Overview (Overview & Analysis Only) ──── */
function renderRootHierarchy() {
  if (!isRootOverview() || view !== 'root') return;
  const tbody = byId('root-hierarchy-rows');
  if (!tbody) return;
  if (!rootAnalyticsCache?.hierarchy) {
    tbody.innerHTML = '<tr><td colspan="10">Loading enterprise hierarchy…</td></tr>';
    return;
  }
  byId('root-hierarchy-subtitle').textContent = `Read-only live production state across all branches (${shortDate(rootAnalyticsCache.startDate)} – ${displayDate(rootAnalyticsCache.endDate)}).`;
  OeeModules.renderHierarchyTree({
    tbody,
    rootNode: rootAnalyticsCache.hierarchy,
    collapsedSet: rootTreeCollapsed,
    onToggle: (nodeId) => {
      if (rootTreeCollapsed.has(nodeId)) rootTreeCollapsed.delete(nodeId);
      else rootTreeCollapsed.add(nodeId);
      renderRootHierarchy();
    },
    onOpenNode: (_id, _type, branchIdValue) => {
      if (branchIdValue) openBranchDetail(branchIdValue);
    },
  });
}

function renderRoot() {
  const branches = state.branches ?? [];
  const hasTrial = branches.some((b) => b.id === 'trial');
  byId('trial-banner').hidden = !hasTrial || trialBannerDismissed;

  const totalMachines = branches.reduce((s, b) => s + (b.equipment ?? 0), 0);
  const totalActive = branches.reduce((s, b) => s + (b.activeTimers ?? 0), 0);
  const totalProduced = branches.reduce((s, b) => s + (b.totals?.total ?? 0), 0);
  const plantData = rootTrendsCache?.plant;

  byId('root-kpis').innerHTML = `
    <div class="panel kpi-card hero">
      <span class="kpi-card-label">Enterprise OEE</span>
      <strong class="kpi-card-value">${percent(plantData?.oee ?? null)}</strong>
      <span class="kpi-card-sub">${branches.length} ${branches.length === 1 ? 'branch' : 'branches'} · ${displayDate(selectedDate)}</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Availability</span>
      <strong class="kpi-card-value">${percent(plantData?.availability ?? null)}</strong>
      <span class="kpi-card-sub">Across all branches</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Performance</span>
      <strong class="kpi-card-value">${percent(plantData?.performance ?? null)}</strong>
      <span class="kpi-card-sub">Weighted ideal output</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Quality</span>
      <strong class="kpi-card-value">${percent(plantData?.quality ?? null)}</strong>
      <span class="kpi-card-sub">${totalProduced > 0 ? `${whole(totalProduced)} total output` : 'No output entered'}</span>
    </div>
    <div class="panel kpi-card">
      <span class="kpi-card-label">Live Equipment</span>
      <strong class="kpi-card-value">${totalActive} / ${totalMachines}</strong>
      <span class="kpi-card-sub">Active timers right now</span>
    </div>`;

  byId('root-compare-box').innerHTML = branches.length ? `
    <div class="branch-compare-list">
      ${branches.map((branch) => {
        const w = branch.oee === null ? 0 : Math.max(0, Math.min(100, branch.oee * 100));
        const trialBadge = branch.id === 'trial' ? '<span class="trial-tag">Trial</span>' : '';
        return `<div class="branch-bar-row">
          <div class="branch-bar-head">
            <span><button type="button" class="link-button" data-branch="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</button>${trialBadge}</span>
            <span class="mono" style="font-weight:700">${percent(branch.oee)}${OeeModules.pillBar(branch.oee)}</span>
          </div>
          <div class="branch-bar-track"><div class="branch-bar-fill ${oeeTier(branch.oee)}" style="width:${w.toFixed(1)}%"></div></div>
          <div class="field-hint">A: ${percent(branch.availability)} · P: ${percent(branch.performance)} · Q: ${percent(branch.quality)} · ${branch.activeTimers ?? 0} active</div>
        </div>`;
      }).join('')}
    </div>` : '<div class="empty"><strong>No branches configured</strong></div>';

  byId('branch-rows').innerHTML = branches.map((branch) => {
    const oeeW = branch.oee === null ? 0 : Math.max(0, Math.min(100, branch.oee * 100));
    const trialBadge = branch.id === 'trial' ? '<span class="trial-tag">Trial</span>' : '';
    return `<tr>
      <td>
        <button type="button" class="link-button" data-branch="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</button>${trialBadge}
        <span class="row-note">${escapeHtml(branch.id)}${branch.operators !== undefined ? ` · ${branch.operators} ${branch.operators === 1 ? 'operator' : 'operators'}` : ''}${branch.deleteRequested ? (branch.deleteApproved ? ' · deletion approved' : ' · awaiting sub-admin approval') : ''}</span>
      </td>
      <td class="num">${whole(branch.equipment)}</td>
      <td class="num">${whole(branch.activeTimers ?? 0)}</td>
      <td class="num">${whole(branch.completed)}</td>
      <td class="num">${percent(branch.availability, true)}</td>
      <td class="num">${percent(branch.performance, true)}</td>
      <td class="num">${percent(branch.quality, true)}</td>
      <td class="num total">
        <span class="oee-cell">
          ${branch.oee !== null ? `<span class="oee-mini-bar"><span class="${oeeTier(branch.oee)}" style="width:${oeeW.toFixed(0)}%"></span></span>` : ''}
          <span>${percent(branch.oee, true)}</span>
        </span>
      </td>
      <td>
        <div class="row-actions">
          <button type="button" class="button sm primary" data-branch="${escapeHtml(branch.id)}">${icon('chart')}Analysis</button>
        </div>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="9">No branches yet.</td></tr>';

  byId('branch-summary').textContent = `${displayDate(selectedDate)} · ${branches.length} ${branches.length === 1 ? 'branch' : 'branches'} monitored (overview & analysis only)`;

  byId('root-trend-range').querySelectorAll('button').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.days) === rootTrendDays));
  });

  if (rootTrendsCache) {
    const palette = ['var(--info)', 'var(--warn)', 'var(--ok)', '#8b6f47', '#4f7cac'];
    const lines = [
      { label: 'Enterprise OEE', color: 'var(--accent)', width: 2.8, area: true, primary: true, get: (d) => d.oee },
      ...branches.slice(0, 4).map((b, i) => ({
        label: b.name,
        color: palette[i % palette.length],
        width: 1.7,
        dash: '4 3',
        get: (d) => d.branches?.[b.id] ?? null,
      })),
    ];
    renderTrendSvg(byId('root-trend-box'), byId('root-trend-legend'), rootTrendsCache.series, lines, (date) => chooseDate(date));
  }
  renderRootHierarchy();
  loadRootTrends();
  loadRootAnalytics();
}

async function loadRootTrends(force = false) {
  if (!isRootOverview()) return;
  const sig = `${selectedDate}:${rootTrendDays}:${(state.branches ?? []).length}`;
  if (!force && rootTrendsSignature === sig && rootTrendsCache) return;
  try {
    const data = await api(`/api/root/trends?date=${encodeURIComponent(selectedDate)}&days=${rootTrendDays}`);
    rootTrendsCache = data;
    rootTrendsSignature = sig;
    if (isRootOverview() && view === 'root') renderRoot();
  } catch { /* ignore transient offline error */ }
}

async function openBranchDetail(id) {
  try {
    const result = await api(`/api/root/branch?id=${encodeURIComponent(id)}&date=${encodeURIComponent(selectedDate)}&days=7`);
    const branch = result.branch;
    openedBranch = branch;
    const subAdminList = (branch.subAdmins ?? []).map((a) => a.username).join(', ');
    byId('branch-detail-title').textContent = `${branch.name} — Analysis`;
    byId('branch-detail-subtitle').textContent = `${displayDate(branch.date)} · ${branch.equipment} machines · ${branch.activeTimers ?? 0} active timers${subAdminList ? ` · Sub-admin: ${subAdminList}` : ''}`;

    byId('branch-oee-strip').innerHTML = `
      <div><span>Overall OEE</span><strong>${percent(branch.oee, true)}</strong></div>
      <div><span>Availability</span><strong>${percent(branch.availability, true)}</strong></div>
      <div><span>Performance</span><strong>${percent(branch.performance, true)}</strong></div>
      <div><span>Quality</span><strong>${percent(branch.quality, true)}</strong></div>`;

    const s = branch.analytics?.summary;
    const teepStrip = byId('branch-teep-strip');
    if (teepStrip) {
      teepStrip.innerHTML = s ? `
        <div><span>7-Day TEEP</span><strong>${percent(s.teep)}</strong></div>
        <div><span>Utilization</span><strong>${percent(s.utilization)}</strong></div>
        <div><span>Hidden Factory Time</span><strong>${OeeModules.hmsText(s.hiddenFactoryMinutes)}</strong></div>
        <div><span>7-Day Down Time</span><strong>${OeeModules.hmsText(s.downtimeMinutes)}</strong></div>` : '';
      teepStrip.hidden = !s;
    }

    if (branch.analytics) {
      renderTrendSvg(
        byId('branch-detail-trend'),
        byId('branch-detail-trend-legend'),
        branch.analytics.series ?? [],
        [
          { label: 'Overall OEE', color: 'var(--accent)', width: 2.6, area: true, primary: true, get: (d) => d.oee },
          { label: 'Availability', color: 'var(--info)', width: 1.5, dash: '4 3', get: (d) => d.availability },
          { label: 'Performance', color: 'var(--warn)', width: 1.5, dash: '4 3', get: (d) => d.performance },
          { label: 'Quality', color: 'var(--ok)', width: 1.5, dash: '2 3', get: (d) => d.quality },
        ],
        null,
      );
      renderPareto(byId('branch-detail-pareto'), branch.analytics.downtimeWindow ?? []);
    }

    byId('branch-totals').innerHTML = `
      <div><span>Target</span><strong>${whole(branch.totals.target)}</strong></div>
      <div><span>Produced</span><strong>${whole(branch.totals.total)}</strong></div>
      <div><span>Good output</span><strong>${whole(branch.totals.good)}</strong></div>
      <div><span>Waste</span><strong>${whole(branch.totals.rejected)}</strong></div>`;
    byId('branch-product-rows').innerHTML = branch.products.map((item) => `
      <tr>
        <td><span class="row-main">${escapeHtml(item.label)}</span></td>
        <td class="num">${whole(item.target)}</td>
        <td class="num">${whole(item.total)}</td>
        <td class="num">${whole(Math.max(0, item.total - item.rejected))}</td>
        <td class="num">${whole(item.rejected)}</td>
      </tr>`).join('') || '<tr><td colspan="5">No production inputs recorded on this date.</td></tr>';
    byId('branch-machine-rows').innerHTML = branch.machines.map((m) => `
      <tr>
        <td><span class="row-main">${escapeHtml(m.name)}</span><span class="row-note">${escapeHtml(assetCode(m))} · ${escapeHtml(m.group)}</span></td>
        <td class="num">${whole(m.target)}</td>
        <td class="num">${whole(m.total)}</td>
        <td class="num">${whole(m.good)}</td>
        <td class="num">${whole(m.rejected)}</td>
        <td class="num">${mins(m.downtime)}</td>
        <td class="num">${percent(m.availability)}</td>
        <td class="num">${percent(m.performance)}</td>
        <td class="num">${percent(m.quality)}</td>
        <td class="num" style="font-weight:700">${percent(m.oee)}</td>
      </tr>`).join('') || '<tr><td colspan="10">No machines configured.</td></tr>';
    byId('request-branch-delete').hidden = branch.id === 'main' || branch.deleteRequested;
    byId('delete-branch').hidden = !branch.deleteApproved;
    byId('branch-detail-dialog').showModal();
  } catch (error) {
    notify(error.message, true);
  }
}

/* ── Main Render Loop ─────────────────────────────────────────────── */
function render(preserveDraft = false) {
  if (!currentUser) return;
  const now = serverNow();
  lastToday = localDate(now);
  const admin = isAdmin();
  const branchAdmin = isBranchAdmin();
  const rootOverview = isRootOverview();
  const operatorRole = !admin;

  if (!admin) selectedDate = lastToday;
  byId('work-date').max = lastToday;
  byId('work-date').value = selectedDate;
  byId('next-date').disabled = selectedDate >= lastToday;
  byId('storage-alert').hidden = !connectionIssue;
  byId('storage-alert').textContent = connectionIssue;

  const activeCount = rootOverview
    ? (state.branches ?? []).reduce((sum, b) => sum + (b.activeTimers ?? 0), 0)
    : state.entries.filter((entry) => entry.end === null).length;
  byId('running-count').classList.toggle('is-live', activeCount > 0);
  byId('running-text').textContent = `${activeCount} active ${activeCount === 1 ? 'timer' : 'timers'}`;

  byId('brand-subtitle').textContent = state.branch?.name ? state.branch.name : rootOverview ? 'HQ Overview & Analysis' : 'Plant Operations';

  const equipmentView = !rootOverview && view === 'equipment';
  const timelineView = admin && view === 'timeline';
  const scoreboardView = !rootOverview && view === 'scoreboard';
  const reportView = admin && view === 'report';
  const adminView = branchAdmin && view === 'admin';
  const rootHomeView = rootOverview && view === 'root';

  byId('equipment-view').hidden = !equipmentView;
  byId('timeline-view').hidden = !timelineView;
  byId('scoreboard-view').hidden = !scoreboardView;
  byId('report-view').hidden = !reportView;
  byId('admin-view').hidden = !adminView;
  byId('root-view').hidden = !rootHomeView;

  byId('top-nav').hidden = !branchAdmin;
  byId('root-nav').hidden = !rootOverview;
  byId('op-nav').hidden = !operatorRole;

  byId('date-tools').hidden = !admin || adminView;
  const showRangePicker = admin && (reportView || rootHomeView);
  byId('range-picker').hidden = !showRangePicker;
  byId('analytics-range-preset').value = analyticsRangePreset;
  byId('custom-start-wrap').hidden = analyticsRangePreset !== 'custom';
  if (analyticsCustomStart) byId('range-start-date').value = analyticsCustomStart;
  byId('range-start-date').max = selectedDate;

  byId('records').hidden = !branchAdmin;
  byId('metrics').hidden = !branchAdmin;
  byId('operator-target-panel').hidden = branchAdmin || !equipmentView || !currentAsset();
  byId('equipment-view').classList.toggle('operator', !branchAdmin);

  if (branchAdmin) {
    for (const nav of ['equipment', 'timeline', 'report', 'scoreboard', 'admin']) {
      const el = byId(`nav-${nav}`);
      if (!el) continue;
      if (view === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  }
  if (rootOverview) {
    const rActive = view === 'root' ? 'overview'
      : view === 'timeline' ? 'timeline'
      : (view === 'report' && analyticsTab === 'pivot') ? 'pivot'
      : 'analytics';
    for (const nav of ['overview', 'timeline', 'analytics', 'pivot']) {
      const el = byId(`rnav-${nav}`);
      if (!el) continue;
      if (rActive === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  }
  if (operatorRole) {
    for (const nav of ['equipment', 'scoreboard']) {
      const el = byId(`onav-${nav}`);
      if (!el) continue;
      if (view === nav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  }

  byId('page-title').textContent = rootHomeView
    ? 'All Production — Enterprise Overview'
    : timelineView ? 'Plant Timeline'
    : scoreboardView ? 'Shop-Floor Andon Scoreboard'
    : adminView ? 'Administration'
    : reportView ? (analyticsTab === 'teep' ? 'TEEP (Hidden Factory)' : analyticsTab === 'downtime' ? 'Downtime & Losses' : analyticsTab === 'pivot' ? 'Interactive Pivot Table' : analyticsTab === 'advanced' ? 'Advanced Analytics' : 'OEE Analytics & Reports')
    : branchAdmin ? 'Equipment tracker' : 'Equipment timers';

  byId('page-description').textContent = adminView
    ? 'Manage equipment lines, operator accounts, equipment assignments, and legacy imports.'
    : timelineView ? 'Synchronized multi-line production state timeline — Running, Down, Changeover, and Planned Stops.'
    : scoreboardView ? 'High-visibility shop-floor Andon wall display with live status banner, target vs actual, and shift timeline.'
    : reportView ? 'All Production hierarchy, 8-card KPI dashboards, Sparkline Analytics, Dual-Axis Pareto, Top Losses, TEEP Hidden Factory, and Pivot Table.'
    : rootHomeView ? 'Enterprise read-only hierarchy, multi-branch OEE trends, and branch analysis across all plant locations.'
    : branchAdmin ? 'Track real-time machine timers, shift timelines, and product run OEE inputs.'
    : 'Select your assigned machine below to view today’s daily target, Andon status, and start or stop an activity timer.';

  byId('account-name').textContent = currentUser.displayName;

  if (rootHomeView) { renderRoot(); return; }
  if (timelineView) { renderTimelineView(); return; }
  if (scoreboardView) { renderScoreboard(now); return; }
  if (reportView) { renderReport(now); return; }
  if (adminView) {
    byId('branch-removal-panel').hidden = isRoot() || !state.branch?.deleteRequested || Boolean(state.branch?.deleteApproved);
    renderEquipmentCatalog();
    return;
  }

  renderRoster(now);
  const asset = currentAsset();
  renderDevice(asset, now);
  if (!asset) return;
  if (!branchAdmin) {
    renderOperatorTargets(asset);
    return;
  }
  const entries = entriesFor(state, asset.id, selectedDate);
  const stats = getStats(asset, selectedDate, now, entries);
  updateMetrics(asset, stats);
  byId('tab-log').setAttribute('aria-pressed', String(recordView === 'log'));
  byId('tab-inputs').setAttribute('aria-pressed', String(recordView === 'inputs'));
  if (recordView === 'log') renderLog(entries, stats, now);
  else if (
    !preserveDraft
    || byId('inputs-form')?.dataset.recordKey !== inputKey(asset.id, selectedDate)
    || (!drafts.has(inputKey(asset.id, selectedDate)) && !byId('inputs-form')?.contains(document.activeElement))
  ) {
    renderInputs(asset);
  }
}

function tick() {
  if (!currentUser) return;
  const now = serverNow();
  if (lastToday !== localDate(now)) render();

  if (view === 'scoreboard' && !isRootOverview()) {
    const plantClockEl = byId('andon-plant-clock');
    if (plantClockEl) plantClockEl.textContent = timeFormat.format(now);
    const asset = allowedAssets().find((a) => a.id === sbAssetId);
    const active = asset ? activeFor(state, asset.id) : null;
    const liveEl = byId('andon-live-clock');
    if (liveEl && active) {
      const cls = OeeModules.classifyLocalEntry(active.type, active.inside);
      liveEl.textContent = cls.state === 'down' ? clockText(elapsed(active.start, now)) : OeeModules.hmsShort(elapsed(active.start, now));
    }
    return;
  }

  if (view === 'report' && isBranchAdmin()) {
    for (const entry of state.entries) {
      if (entry.end === null) {
        const el = document.querySelector(`[data-floor-clock="${CSS.escape(entry.asset)}"]`);
        if (el) el.textContent = clockText(elapsed(entry.start, now));
      }
    }
    if (state.entries.some((entry) => entry.end === null && entry.date === selectedDate)) updateReport(now);
    return;
  }
  if (view !== 'equipment' || isRootOverview()) return;

  for (const entry of state.entries) {
    if (entry.end === null) {
      const el = document.querySelector(`[data-roster-clock="${CSS.escape(entry.asset)}"]`);
      if (el) el.textContent = clockText(elapsed(entry.start, now));
    }
  }
  const asset = currentAsset();
  if (!asset) return;
  const active = activeFor(state, asset.id);
  if (!active) return;
  const text = clockText(elapsed(active.start, now));
  const clockEl = byId('timer-clock');
  if (clockEl) clockEl.textContent = text;
  const andonEl = byId('device-andon-clock');
  if (andonEl) andonEl.textContent = OeeModules.hmsShort(elapsed(active.start, now));
  const activeLog = byId('active-log-time');
  if (activeLog) activeLog.textContent = text;
  if (!isBranchAdmin() || active.date !== selectedDate) return;
  const stats = getStats(asset, selectedDate, now);
  updateMetrics(asset, stats);
  if (recordView === 'log') updateBalance(stats);
}

/* ── CSV Exports (Aligned Columns!) ───────────────────────────────── */
function saveCsv(filename, rows) {
  const cell = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') return String(value);
    const text = /^[\s\uFEFF]*[=+\-@]/.test(String(value)) ? `'${value}` : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const file = new Blob(['\uFEFF', rows.map((row) => row.map(cell).join(',')).join('\r\n'), '\r\n'], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function csvTime(value) {
  if (value === null) return '';
  const offset = plant.offset(value);
  return `${localDateTime(value)}${offset < 0 ? '-' : '+'}${two(Math.floor(Math.abs(offset) / 60))}:${two(Math.abs(offset) % 60)}`;
}

function exportLog() {
  if (!isBranchAdmin()) return;
  const asset = currentAsset();
  if (!asset) return;
  const rows = [['Work date', 'Equipment ID', 'Equipment', 'Completed activity', 'Selected at start', 'Started at', 'Ended at', 'Duration (min)', 'Classification', 'Reason or notes', 'Started by', 'Stopped by', 'Admin entry or edit by']];
  const now = serverNow();
  const entries = entriesFor(state, asset.id, selectedDate).sort((left, right) => left.start - right.start);
  for (const entry of entries) {
    rows.push([
      entry.date, assetCode(asset), asset.name,
      entry.end === null ? '' : activities[entry.type]?.label ?? entry.type,
      entry.initialType === 'pending' ? '' : activities[entry.initialType]?.label ?? '',
      csvTime(entry.start), csvTime(entry.end),
      Number((elapsed(entry.start, entry.end ?? now) / minute).toFixed(4)),
      entry.type === 'production' ? 'Production time' : entry.inside ? 'Planned downtime' : 'Unplanned downtime',
      entry.notes, entry.startedBy, entry.stoppedBy, entry.editedBy,
    ]);
  }
  saveCsv(`OEE-Time-Log-${assetCode(asset)}-${selectedDate}.csv`, rows);
}

function exportReport() {
  if (isRootOverview()) {
    const data = rootAnalyticsCache;
    if (!data?.hierarchy) return;
    const rows = [['Level', 'Asset Name', 'Production State', 'Reason', 'Part / Product', 'OEE (%)', 'Availability (%)', 'Performance (%)', 'Quality (%)', 'TEEP (%)', 'In Count', 'Good Count', 'Run Time', 'Down Time', 'Planned Stop']];
    const pctNum = (v) => (v === null || v === undefined ? null : Number((v * 100).toFixed(2)));
    const walk = (n) => {
      rows.push([
        n.type, n.name, n.liveStateLabel, n.liveReason, n.activePart,
        pctNum(n.oee), pctNum(n.availability), pctNum(n.performance), pctNum(n.quality), pctNum(n.teep),
        n.inCount, n.goodCount, OeeModules.hmsText(n.runMinutes), OeeModules.hmsText(n.downMinutes), OeeModules.hmsText(n.plannedStopMinutes),
      ]);
      for (const c of (n.children ?? [])) walk(c);
    };
    walk(data.hierarchy);
    saveCsv(`OEE-Enterprise-Production-${data.startDate}-to-${data.endDate}.csv`, rows);
    return;
  }
  if (!isBranchAdmin()) return;
  const rows = [[
    'Work date', 'Equipment ID', 'Equipment', 'Group', 'Output unit',
    'Planned production (min)', 'Run time (min)', 'Planned downtime (min)', 'Unplanned downtime (min)', 'Total downtime (min)',
    'Minutes over planned time', 'Product runs', 'Total ideal time (min)', 'Planned output', 'Theoretical output',
    'Total output', 'Good output', 'Rejected output', 'Availability (%)', 'Performance (%)', 'Quality (%)', 'OEE (%)',
  ]];
  const now = serverNow();
  const rounded = (value, digits = 4) => value === null || value === undefined ? null : Number(value.toFixed(digits));
  const pct = (value) => value === null || value === undefined ? null : rounded(value * 100, 2);
  for (const asset of reportAssets()) {
    const stats = getStats(asset, selectedDate, now);
    rows.push([
      selectedDate, assetCode(asset), asset.name, asset.group, asset.unit,
      stats.plannedMinutes, rounded(stats.run),
      rounded(stats.hasTime ? stats.plannedDowntime : null),
      rounded(stats.hasTime ? stats.unplannedDowntime : null),
      rounded(stats.hasTime ? stats.downtime : null),
      rounded(stats.remaining === null ? null : Math.max(0, -stats.remaining)),
      stats.productRuns?.map((run) => [run.name, run.product, run.brand, run.packSize, `${run.idealCycleSeconds}s`].filter(Boolean).join(' · ')).join(' | ') ?? 'Legacy standard',
      rounded(stats.idealTimeMinutes), stats.plannedQuantity, rounded(stats.theoretical),
      stats.total, stats.good, stats.rejected,
      pct(stats.available), pct(stats.performance), pct(stats.quality), pct(stats.oee),
    ]);
  }
  saveCsv(`OEE-Report-${state.branch?.id ?? 'branch'}-${selectedDate}.csv`, rows);
}

function exportPivotCsv() {
  if (!lastPivotModel || !lastPivotModel.rows?.length) {
    notify('No pivot rows to export.', true);
    return;
  }
  const rows = OeeModules.buildPivotCsvRows(lastPivotModel);
  const scope = isRootOverview() ? 'enterprise' : (state.branch?.id ?? 'branch');
  saveCsv(`OEE-Pivot-${scope}-${selectedDate}.csv`, rows);
}

/* ── Timers & Activity Dialog (with Tactile Quick-Select Chips) ───── */
function buildActivityChips() {
  byId('activity-type').innerHTML = '<option value="">Choose an activity</option>'
    + Object.entries(activities).map(([type, info]) => `<option value="${type}">${escapeHtml(info.label)}</option>`).join('');
  byId('activity-chips').innerHTML = Object.entries(activities).map(([type, info]) => `
    <button type="button" class="activity-chip ${type === 'production' ? 'is-prod' : ''}" data-activity-chip="${type}" aria-pressed="false">
      <span>${escapeHtml(info.label)}</span>
      <span class="chip-tag">${type === 'production' ? 'Run' : 'Stop'}</span>
    </button>`).join('');
}

function selectActivityType(type, { preservePlan = false } = {}) {
  byId('activity-type').value = type;
  byId('activity-chips').querySelectorAll('[data-activity-chip]').forEach((chip) => {
    chip.setAttribute('aria-pressed', String(chip.dataset.activityChip === type));
  });
  if (!preservePlan) {
    const stopped = dialogContext?.mode === 'stop' ? dialogContext.entry : null;
    byId('activity-plan').value = stopped?.type === type ? (stopped.inside ? 'in' : 'out') : activities[type]?.defaultPlan ?? '';
  }
  updateActivityClassification(type);
  byId('dialog-error').hidden = true;
}

function updateActivityClassification(type) {
  const classification = byId('activity-classification-field');
  const select = byId('activity-plan');
  const requiresDowntimeType = Boolean(type) && type !== 'production';
  classification.hidden = !requiresDowntimeType;
  select.required = requiresDowntimeType;
  if (type === 'production') select.value = 'in';
  if (!type) select.value = '';
}

async function startTimer() {
  const asset = currentAsset();
  if (!asset) return;
  const buttons = [byId('start-activity'), byId('sb-start-timer')].filter(Boolean);
  buttons.forEach((b) => { b.disabled = true; });
  try {
    await api('/api/timers/start', {
      asset: asset.id, date: localDate(), type: 'production', inside: true, notes: '', pending: true,
    });
    analyticsSignature = '';
    await syncSaved(true);
    (view === 'scoreboard' ? byId('sb-stop-timer') : byId('stop-timer'))?.focus();
    notify('Timer started. Choose the activity when you stop it.');
  } catch (error) {
    await syncSaved();
    notify(error.message, true);
  } finally {
    [byId('start-activity'), byId('sb-start-timer')].filter(Boolean).forEach((b) => { b.disabled = false; });
  }
}

async function stopTimer() {
  const active = activeFor(state, selectedAsset);
  if (!active || (isBranchAdmin() && active.date !== selectedDate) || openingStop) return;
  openingStop = true;
  const buttons = [byId('stop-timer'), byId('sb-stop-timer')].filter(Boolean);
  buttons.forEach((b) => { b.disabled = true; });
  try {
    const stop = await api('/api/timers/mark-stop', { asset: active.asset, id: active.id });
    if (currentUser && selectedAsset === active.asset) openDialog('stop', active, stop);
  } catch (error) {
    syncSaved();
    notify(error.message, true);
  } finally {
    [byId('stop-timer'), byId('sb-stop-timer')].filter(Boolean).forEach((b) => { b.disabled = false; });
    openingStop = false;
  }
}

function openDialog(mode, entry, stop) {
  const asset = currentAsset();
  if (!asset || (!isBranchAdmin() && !['start', 'stop'].includes(mode))) return;
  const active = mode === 'switch' ? activeFor(state, asset.id) : null;
  if (mode === 'switch' && active?.date !== selectedDate) return;
  const captions = {
    start: ['Start timer', 'Start timer'],
    stop: ['Stop timer', 'Save completed activity'],
    switch: ['Switch activity', 'Switch timer'],
    manual: ['Add time entry', 'Save entry'],
    edit: ['Edit time entry', 'Save changes'],
  };
  const usesTimes = mode === 'manual' || mode === 'edit';
  const stopping = mode === 'stop';
  dialogContext = { mode, assetId: asset.id, date: stopping ? entry.date : selectedDate, activeId: active?.id, entry, stop };
  byId('activity-form').reset();
  byId('dialog-title').textContent = captions[mode][0];
  byId('dialog-save').textContent = captions[mode][1];
  byId('dialog-subtitle').textContent = `${asset.name} · ${displayDate(dialogContext.date)}`;
  byId('activity-label').textContent = stopping ? 'Completed activity' : mode === 'switch' ? 'Next activity' : 'Activity';
  byId('stop-details').hidden = !stopping;
  if (stopping) {
    byId('stop-details').textContent = `${entry.initialType === 'pending' ? 'Select the completed activity below.' : `Started as ${activities[entry.type]?.label ?? entry.type}.`} Stop marked at ${displayTime(stop.endedAt, dialogContext.date)}.`;
  }
  byId('delete-entry').hidden = mode !== 'edit';
  byId('dialog-dates').hidden = !usesTimes;
  byId('dialog-error').hidden = true;
  byId('activity-notes').value = entry?.notes ?? '';
  const type = mode === 'edit' ? entry.type : mode === 'manual' ? 'production' : '';
  if (mode === 'edit') {
    byId('activity-plan').value = entry.inside ? 'in' : 'out';
    selectActivityType(type, { preservePlan: true });
  } else {
    selectActivityType(type);
  }
  for (const id of ['activity-start', 'activity-end']) byId(id).required = usesTimes;
  if (usesTimes) {
    const now = serverNow();
    const today = selectedDate === localDate(now);
    const midnight = plant.parse(`${selectedDate}T00:00:00`);
    const start = today ? Math.max(midnight, now - 15 * minute) : plant.parse(`${selectedDate}T08:00:00`);
    const end = today ? now : start + 15 * minute;
    byId('activity-start').value = localDateTime(entry?.start ?? start);
    byId('activity-end').value = localDateTime(entry?.end ?? end);
  }
  byId('activity-dialog').showModal();
  byId('activity-chips').querySelector('[data-activity-chip]')?.focus();
}

function dialogError(message) {
  const error = byId('dialog-error');
  error.textContent = message;
  error.hidden = false;
}

function enteredTime(id, existing) {
  const value = byId(id).value;
  if (existing != null && localDateTime(existing) === (value.length === 16 ? `${value}:00` : value)) return existing;
  const timestamp = plant.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error('Enter a valid plant start time and end time.');
  return timestamp;
}

async function saveActivity(event) {
  event.preventDefault();
  const context = dialogContext;
  if (!context || !currentUser) return;
  const { mode, assetId, date, activeId, entry, stop } = context;
  const type = byId('activity-type').value;
  if (!type) {
    dialogError('Select an activity before saving.');
    byId('activity-chips').querySelector('[data-activity-chip]')?.focus();
    return;
  }
  if (type !== 'production' && !byId('activity-plan').value) {
    dialogError('Choose Planned downtime or Unplanned downtime.');
    byId('activity-plan').focus();
    return;
  }
  const inside = type === 'production' ? true : byId('activity-plan').value === 'in';
  const notes = byId('activity-notes').value.trim();
  const save = byId('dialog-save');
  save.disabled = true;
  byId('dialog-error').hidden = true;
  try {
    let message;
    const fields = { asset: assetId, date, type, inside, notes };
    if (mode === 'manual' || mode === 'edit') {
      const start = enteredTime('activity-start', entry?.start);
      const end = enteredTime('activity-end', entry?.end);
      if (end <= start) throw new Error('The end time must be after the start time.');
      await api('/api/admin/entries', { ...fields, start, end, id: entry?.id, revision: entry?.revision });
      recordView = 'log';
      message = 'Time entry saved.';
    } else if (mode === 'stop') {
      const saved = await api('/api/timers/stop', { ...fields, id: entry.id, mark: stop.mark });
      message = `${activities[type].label} saved · ${clockText(saved.duration)}`;
    } else {
      await api(mode === 'switch' ? '/api/admin/timers/switch' : '/api/timers/start', { ...fields, id: activeId });
      message = `${activities[type].label} timer started.`;
    }
    byId('activity-dialog').close();
    analyticsSignature = '';
    await syncSaved(true);
    byId(mode === 'manual' || mode === 'edit' ? 'add-entry' : mode === 'stop' ? 'start-activity' : 'stop-timer')?.focus();
    notify(message);
  } catch (error) {
    dialogError(error.message);
    if (error.status === 409) syncSaved();
  } finally {
    save.disabled = false;
  }
}

async function deleteEntry() {
  const entry = dialogContext?.entry;
  if (!isBranchAdmin() || !entry || !window.confirm('Delete this time entry? The OEE calculation will update.')) return;
  try {
    await api('/api/admin/delete-entry', { id: entry.id, revision: entry.revision });
    byId('activity-dialog').close();
    analyticsSignature = '';
    await syncSaved(true);
    byId('add-entry')?.focus();
    notify('Time entry deleted.');
  } catch (error) {
    dialogError(error.message);
  }
}

async function saveInputs(event) {
  event.preventDefault();
  if (!isBranchAdmin()) return;
  const form = event.target;
  const [asset, date] = form.dataset.recordKey.split('/');
  const key = form.dataset.recordKey;
  const numeric = new Set(['plannedMinutes', 'idealCycleSeconds', 'plannedQuantity', 'total', 'rejected']);
  const values = {
    productRuns: [...form.querySelectorAll('.product-run')].map((row) => {
      const run = { id: row.dataset.runId };
      for (const field of row.querySelectorAll('[data-field]')) {
        run[field.dataset.field] = numeric.has(field.dataset.field)
          ? (Number.isNaN(field.valueAsNumber) ? null : field.valueAsNumber)
          : field.value.trim();
      }
      return run;
    }),
  };
  const errorLabel = byId('inputs-error');
  try {
    if (!values.productRuns.length) throw new Error('Add at least one product run.');
    for (const [index, run] of values.productRuns.entries()) {
      if (run.plannedMinutes === null || run.idealCycleSeconds === null || run.idealCycleSeconds <= 0) {
        throw new Error(`Enter planned time and an ideal cycle time above zero for product run ${index + 1}.`);
      }
      if (['plannedQuantity', 'total', 'rejected'].some((name) => run[name] !== null && !Number.isSafeInteger(run[name]))) {
        throw new Error('Enter output counts as whole numbers.');
      }
      if (run.total !== null && run.rejected !== null && run.rejected > run.total) {
        throw new Error('Rejected output cannot exceed total output.');
      }
    }
    const previous = draftBases.has(key) ? draftBases.get(key) : state.inputs[key] ?? null;
    await api('/api/admin/inputs', { asset, date, values, previous });
    drafts.delete(key);
    draftBases.delete(key);
    analyticsSignature = '';
    await syncSaved(true);
    byId('inputs-form')?.querySelector('button[type="submit"]')?.focus();
    notify('Production inputs saved.');
  } catch (error) {
    errorLabel.textContent = error.message;
    errorLabel.hidden = false;
  }
}

function selectAsset(assetId, focus = false) {
  if (!allowedAssets().some((asset) => asset.id === assetId)) return;
  selectedAsset = assetId;
  recordView = 'log';
  setView('equipment');
  if (focus) byId('equipment-list').querySelector(`[data-asset="${CSS.escape(assetId)}"]`)?.focus();
}

/* ── Sync & Auth Bootstrap ────────────────────────────────────────── */
async function syncSaved(force = false) {
  if (!currentUser || (!force && syncPending)) return;
  const sequence = ++syncVersion;
  syncPending = sequence;
  const date = isAdmin() ? selectedDate : localDate();
  const sentAt = Date.now();
  try {
    const result = await api(`/api/state?date=${encodeURIComponent(date)}`);
    if (!currentUser || sequence !== syncVersion) return;
    if (result.user.username !== currentUser.username || result.user.role !== currentUser.role) {
      showSignedOut();
      await bootstrap();
      return;
    }
    const expectedBranch = isRoot() ? null : currentUser.branchId;
    if (result.activeBranch !== expectedBranch) return;
    applyClock(result.now, sentAt);
    const assetsChanged = JSON.stringify(result.assets) !== JSON.stringify(assets);
    assets = result.assets;
    const next = {
      entries: result.entries,
      inputs: result.inputs,
      branches: result.branches ?? [],
      branch: result.branch ?? null,
      options: result.options ?? { products: [], brands: [] },
    };
    const changed = assetsChanged || JSON.stringify(next) !== JSON.stringify(state) || JSON.stringify(result.user) !== JSON.stringify(currentUser);
    const recovered = Boolean(connectionIssue);
    state = next;
    currentUser = result.user;
    if (!currentAsset()) selectedAsset = allowedAssets()[0]?.id;
    connectionIssue = '';
    if (changed || force || recovered) {
      render(!force && !recovered);
      if (view === 'admin' && isBranchAdmin() && force) loadAccounts();
      if ((view === 'report' || view === 'timeline') && isBranchAdmin() && changed) loadBranchAnalytics(true);
      if (isRootOverview() && changed) {
        loadRootTrends(true);
        loadRootAnalytics(true);
      }
    }
  } catch (error) {
    if (!currentUser || sequence !== syncVersion) return;
    if (connectionIssue !== error.message) {
      connectionIssue = error.message;
      render();
    }
  } finally {
    if (syncPending === sequence) syncPending = 0;
  }
}

function showSignedOut(message = '', details = { configured: true, canSetUp: false }) {
  currentUser = null;
  syncVersion++;
  syncPending = 0;
  state = emptyState();
  accountList = [];
  editedAccount = null;
  editedEquipment = null;
  dialogContext = null;
  openedBranch = null;
  analyticsCache = null;
  analyticsSignature = '';
  rootTrendsCache = null;
  rootTrendsSignature = '';
  rootAnalyticsCache = null;
  rootAnalyticsSignature = '';
  analyticsAssetFilter = '';
  analyticsBranchFilter = '';
  timelineSelectedSeg = null;
  sbAssetId = null;
  sbAutoCycle = false;
  if (sbAutoCycleTimer) { clearInterval(sbAutoCycleTimer); sbAutoCycleTimer = null; }
  connectionIssue = '';
  drafts.clear();
  draftBases.clear();
  for (const id of ['activity-dialog', 'operator-dialog', 'equipment-dialog', 'add-run-dialog', 'branch-dialog', 'branch-detail-dialog']) {
    if (byId(id).open) byId(id).close();
  }
  for (const id of ['record-body', 'report-rows', 'operator-rows', 'equipment-rows', 'device', 'equipment-list', 'operator-target-body', 'hierarchy-rows', 'root-hierarchy-rows', 'andon-bezel', 'plant-timeline-canvas']) {
    const el = byId(id);
    if (el) el.textContent = '';
  }
  byId('activity-form').reset();
  byId('operator-form').reset();
  byId('equipment-form').reset();
  byId('add-run-form').reset();
  byId('branch-form').reset();
  byId('assignment-list').textContent = '';
  byId('account-name').textContent = '';
  byId('brand-subtitle').textContent = 'Plant Operations';
  byId('toast').textContent = '';
  buildMetrics();
  for (const id of ['app-screen', 'top-nav', 'root-nav', 'op-nav', 'account-menu', 'running-count']) byId(id).hidden = true;
  byId('auth-screen').hidden = false;
  setup = details.canSetUp;
  const waiting = !details.configured && !setup;
  byId('auth-title').textContent = setup ? 'Create administrator account' : waiting ? 'OEE Monitor setup' : 'Sign in to OEE Monitor';
  byId('auth-description').textContent = setup
    ? 'Choose an initial password to set up Main Admin (overview & analysis), Main Branch admin (main-admin), and a pre-seeded Trial Branch (trial-admin, trial-op1, trial-op2) ready for immediate trial testing.'
    : waiting ? 'Create the administrator account from the computer running OEE Monitor, then try again.'
    : 'Sign in as Main Admin (overview & analysis), a Branch Sub-Admin, or a Shop-Floor Operator.';
  byId('auth-form').reset();
  byId('auth-form').hidden = waiting;
  byId('auth-username-field').hidden = setup;
  byId('auth-username').required = !setup;
  byId('auth-username').value = setup ? 'admin' : '';
  byId('auth-password').autocomplete = setup ? 'new-password' : 'current-password';
  byId('auth-password').minLength = setup ? 10 : 0;
  byId('auth-confirm-field').hidden = !setup;
  byId('auth-confirm').required = setup;
  byId('auth-submit').textContent = setup ? 'Create administrator' : 'Sign in';
  byId('auth-retry').hidden = !waiting;
  authError(message);
}

function authError(message) {
  byId('auth-error').textContent = message;
  byId('auth-error').hidden = !message;
}

async function bootstrap(afterSetup = false) {
  const sentAt = Date.now();
  try {
    const details = await api('/api/session');
    plant = plantCalendar(details.timeZone);
    timeFormat = new Intl.DateTimeFormat(undefined, { timeZone: details.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    smallDateFormat = new Intl.DateTimeFormat(undefined, { timeZone: details.timeZone, month: 'short', day: 'numeric' });
    applyClock(details.now, sentAt);
    if (!details.user) {
      showSignedOut('', details);
      return;
    }
    if (currentUser && (currentUser.username !== details.user.username || currentUser.role !== details.user.role)) showSignedOut();
    currentUser = details.user;
    if (afterSetup) {
      trialBannerDismissed = false;
      try { sessionStorage.removeItem('oee_trial_banner_dismissed'); } catch { /* ignore */ }
    }
    view = isRootOverview() ? 'root' : 'equipment';
    recordView = 'log';
    selectedDate = localDate();
    selectedAsset = allowedAssets()[0]?.id;
    byId('equipment-search').value = '';
    byId('auth-screen').hidden = true;
    for (const id of ['app-screen', 'account-menu', 'running-count']) byId(id).hidden = false;
    await syncSaved(true);
    if (view === 'admin' && isBranchAdmin()) await loadAccounts();
  } catch (error) {
    showSignedOut(error.message, { configured: false, canSetUp: false });
    byId('auth-title').textContent = 'OEE Monitor unavailable';
    byId('auth-description').textContent = 'Start OEE Monitor on the host computer and open the address shown there.';
  }
}

async function submitAuth(event) {
  event.preventDefault();
  const password = byId('auth-password').value;
  if (setup && password !== byId('auth-confirm').value) {
    authError('The passwords must match.');
    return;
  }
  const button = byId('auth-submit');
  button.disabled = true;
  authError('');
  try {
    await api(setup ? '/api/setup' : '/api/login', { username: byId('auth-username').value, password });
    byId('auth-form').reset();
    await bootstrap(setup);
  } catch (error) {
    authError(error.message);
  } finally {
    button.disabled = false;
  }
}

async function signOut() {
  const button = byId('sign-out');
  button.disabled = true;
  try {
    await api('/api/logout', {});
    showSignedOut();
    byId('auth-username').focus();
  } catch (error) {
    notify(error.message, true);
  } finally {
    button.disabled = false;
  }
}

/* ── Equipment & Account Administration ───────────────────────────── */
function assignmentLabel(account) {
  if (account.role === 'admin') return 'All branch equipment';
  const assigned = assets.filter((asset) => account.assetIds.includes(asset.id));
  if (!assigned.length) return 'Unassigned';
  return assigned.map((asset) => asset.name).join(', ');
}

function renderEquipmentCatalog() {
  if (!isBranchAdmin()) return;
  byId('equipment-summary').textContent = `${assets.length} ${assets.length === 1 ? 'equipment line' : 'equipment lines'} configured in ${state.branch?.name ?? 'this branch'}.`;
  byId('equipment-rows').innerHTML = assets.map((asset) => `<tr>
    <td><span class="row-main">${escapeHtml(asset.name)}</span></td>
    <td class="mono">${escapeHtml(assetCode(asset))}</td>
    <td><span class="meta-chip">${escapeHtml(asset.group)}</span></td>
    <td>${escapeHtml(asset.unit)}</td>
    <td class="action-cell">
      <div class="row-actions">
        <button type="button" class="button sm" data-edit-equipment="${escapeHtml(asset.id)}">Edit</button>
        <button type="button" class="button sm danger" data-delete-equipment="${escapeHtml(asset.id)}">Delete</button>
      </div>
    </td>
  </tr>`).join('');
}

function openEquipmentDialog(asset = null) {
  if (!isBranchAdmin()) return;
  editedEquipment = asset;
  byId('equipment-form').reset();
  byId('equipment-dialog-title').textContent = asset ? 'Edit equipment' : 'Add equipment';
  byId('equipment-dialog-subtitle').textContent = asset
    ? `Update details for ${assetCode(asset)}. Recorded time and production history stays intact.`
    : 'Create equipment for time tracking and OEE reporting in this branch.';
  byId('equipment-save').textContent = asset ? 'Save changes' : 'Add equipment';
  byId('equipment-name').value = asset?.name ?? '';
  byId('equipment-id').value = asset ? assetCode(asset) : '';
  byId('equipment-id').readOnly = Boolean(asset);
  byId('equipment-group').value = asset?.group ?? 'Production';
  byId('equipment-unit').value = asset?.unit ?? '';
  byId('equipment-error').hidden = true;
  byId('equipment-dialog').showModal();
  byId('equipment-name').focus();
}

async function saveEquipment(event) {
  event.preventDefault();
  if (!isBranchAdmin()) return;
  const button = byId('equipment-save');
  button.disabled = true;
  byId('equipment-error').hidden = true;
  try {
    const endpoint = editedEquipment ? '/api/admin/update-equipment' : '/api/admin/equipment';
    const { equipment } = await api(endpoint, {
      name: byId('equipment-name').value,
      id: editedEquipment ? editedEquipment.id : byId('equipment-id').value,
      group: byId('equipment-group').value,
      unit: byId('equipment-unit').value,
    });
    byId('equipment-dialog').close();
    await syncSaved(true);
    notify(editedEquipment ? `${equipment.name} updated.` : `${equipment.name} added.`);
    editedEquipment = null;
  } catch (error) {
    byId('equipment-error').textContent = error.message;
    byId('equipment-error').hidden = false;
  } finally {
    button.disabled = false;
  }
}

async function deleteEquipment(id) {
  const asset = assets.find((item) => item.id === id);
  if (!asset || !isBranchAdmin() || !window.confirm(`Delete ${asset.name}?`)) return;
  try {
    await api('/api/admin/delete-equipment', { id });
    if (selectedAsset === id) selectedAsset = undefined;
    await syncSaved(true);
    notify(`${asset.name} deleted.`);
  } catch (error) {
    notify(error.message, true);
  }
}

async function loadAccounts() {
  if (!isBranchAdmin()) return;
  try {
    const { accounts } = await api('/api/admin/operators');
    if (!isBranchAdmin()) return;
    accountList = accounts;
    const disabled = accounts.filter((account) => account.role === 'operator' && !account.enabled).length;
    byId('operator-summary').textContent = disabled
      ? `${disabled} operator ${disabled === 1 ? 'account needs' : 'accounts need'} a password and sign-in enabled.`
      : 'Manage operator credentials and equipment assignments.';
    byId('operator-rows').innerHTML = accounts.map((account) => `<tr>
      <td>
        <span class="row-main">${escapeHtml(account.displayName)}</span>
        <span class="row-note">${escapeHtml(account.username)} · ${account.role === 'admin' ? 'Branch Admin' : 'Operator'}</span>
      </td>
      <td>${escapeHtml(assignmentLabel(account))}</td>
      <td><span class="plan-label ${account.enabled ? '' : 'muted'}">${account.enabled ? 'Enabled' : account.hasPassword ? 'Disabled' : 'Needs password'}</span></td>
      <td class="action-cell">
        <div class="row-actions">
          <button type="button" class="button sm" aria-label="${account.enabled || account.hasPassword ? 'Edit' : 'Set up'} ${escapeHtml(account.username)}" data-account="${escapeHtml(account.username)}">${account.enabled || account.hasPassword ? 'Edit' : 'Set up'}</button>
          ${account.role === 'operator' ? `<button type="button" class="button sm danger" aria-label="Delete ${escapeHtml(account.username)}" data-delete-operator="${escapeHtml(account.username)}">Delete</button>` : ''}
        </div>
      </td>
    </tr>`).join('');
  } catch (error) {
    byId('operator-summary').textContent = error.message;
  }
}

function syncOperatorRoleFields() {
  const isNewAdmin = !editedAccount && isRoot() && byId('operator-role').value === 'admin';
  const primary = editedAccount?.role === 'admin' || isNewAdmin;
  byId('operator-enabled-field').hidden = primary;
  byId('operator-assignments').hidden = primary;
  byId('operator-password').required = primary
    ? !editedAccount?.hasPassword
    : (!editedAccount?.hasPassword && byId('operator-enabled').checked);
}

function openAccount(account) {
  if (!isBranchAdmin()) return;
  editedAccount = account ?? null;
  const primary = account?.role === 'admin';
  byId('operator-form').reset();
  byId('operator-dialog-title').textContent = primary ? 'Edit branch administrator' : account ? 'Edit operator' : 'Add account';
  byId('operator-dialog-subtitle').textContent = account
    ? `${account.username} · ${assignmentLabel(account)}`
    : 'Create an account for this branch and assign equipment access.';
  byId('operator-username-field').hidden = Boolean(account);
  byId('operator-username').required = !account;
  byId('operator-username').value = account?.username ?? '';
  byId('operator-role-field').hidden = Boolean(account) || !isRoot();
  byId('operator-role').value = account?.role ?? 'operator';
  byId('operator-name').value = account?.displayName ?? '';
  byId('operator-enabled').checked = account?.enabled || !account?.hasPassword;
  byId('operator-password-label').textContent = account?.hasPassword ? 'New password (optional)' : 'Password';
  byId('assignment-list').innerHTML = primary ? '' : assets.map((asset) => `
    <label><input type="checkbox" name="assignment" value="${escapeHtml(asset.id)}" ${account?.assetIds.includes(asset.id) ? 'checked' : ''}>${escapeHtml(asset.name)}</label>`).join('');
  byId('delete-operator').hidden = !account || primary;
  syncOperatorRoleFields();
  byId('operator-error').hidden = true;
  byId('operator-dialog').showModal();
  byId(account ? 'operator-name' : 'operator-username').focus();
}

async function deleteOperator(username) {
  const account = accountList.find((item) => item.username === username);
  if (!account || account.role !== 'operator' || !isBranchAdmin()) return;
  if (!window.confirm(`Delete operator ${account.displayName} (${account.username})? Recorded time history will be preserved.`)) return;
  try {
    await api('/api/admin/delete-operator', { username: account.username });
    if (byId('operator-dialog').open && editedAccount?.username === account.username) {
      byId('operator-dialog').close();
      editedAccount = null;
    }
    await loadAccounts();
    notify(`${account.displayName} deleted.`);
  } catch (error) {
    notify(error.message, true);
  }
}

async function saveAccount(event) {
  event.preventDefault();
  if (!isBranchAdmin()) return;
  const button = byId('operator-save');
  button.disabled = true;
  byId('operator-error').hidden = true;
  try {
    const { account } = await api('/api/admin/operators', {
      username: editedAccount?.username ?? byId('operator-username').value,
      displayName: byId('operator-name').value,
      password: byId('operator-password').value,
      enabled: byId('operator-enabled').checked,
      role: !editedAccount && isRoot() ? byId('operator-role').value : undefined,
      assetIds: [...byId('assignment-list').querySelectorAll('input:checked')].map((input) => input.value),
      create: !editedAccount,
    });
    byId('operator-dialog').close();
    byId('operator-form').reset();
    await loadAccounts();
    if (account.role === 'admin') await syncSaved();
    byId('operator-rows').querySelector(`[data-account="${CSS.escape(account.username)}"]`)?.focus();
    notify('Account saved.');
  } catch (error) {
    byId('operator-error').textContent = error.message;
    byId('operator-error').hidden = false;
  } finally {
    button.disabled = false;
  }
}

async function importBackup(input) {
  const [file] = input.files;
  input.value = '';
  if (!file || !isBranchAdmin()) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose a backup file smaller than 8 MB.');
    let data;
    try { data = JSON.parse(await file.text()); } catch { throw new Error('This backup file could not be read.'); }
    const result = await api('/api/admin/import', data);
    analyticsSignature = '';
    await syncSaved(true);
    notify(`Imported ${result.entries} time ${result.entries === 1 ? 'entry' : 'entries'} and ${result.inputs} production ${result.inputs === 1 ? 'record' : 'records'}. ${result.skipped} already present.`);
  } catch (error) {
    notify(error.message, true);
  }
}

/* ── Event Bindings ───────────────────────────────────────────────── */
document.querySelectorAll('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
initTheme();
buildActivityChips();

byId('theme-toggle').addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

byId('brand-home').addEventListener('click', () => {
  if (!currentUser) return;
  if (isRoot()) setView('root');
  else setView('equipment');
});

byId('dismiss-trial-banner').addEventListener('click', () => {
  trialBannerDismissed = true;
  byId('trial-banner').hidden = true;
  try { sessionStorage.setItem('oee_trial_banner_dismissed', '1'); } catch { /* ignore */ }
});

byId('auth-form').addEventListener('submit', submitAuth);
byId('auth-retry').addEventListener('click', () => bootstrap());
byId('sign-out').addEventListener('click', signOut);
byId('nav-equipment').addEventListener('click', () => setView('equipment'));
byId('nav-timeline').addEventListener('click', () => setView('timeline'));
byId('nav-report').addEventListener('click', () => setView('report'));
byId('nav-scoreboard').addEventListener('click', () => {
  sbAssetId = selectedAsset || allowedAssets()[0]?.id || null;
  setView('scoreboard');
});
byId('nav-admin').addEventListener('click', () => setView('admin'));

byId('rnav-overview').addEventListener('click', () => setView('root'));
byId('rnav-timeline').addEventListener('click', () => setView('timeline'));
byId('rnav-analytics').addEventListener('click', () => setView('report', analyticsTab === 'pivot' ? 'overview' : analyticsTab));
byId('rnav-pivot').addEventListener('click', () => setView('report', 'pivot'));

byId('onav-equipment').addEventListener('click', () => setView('equipment'));
byId('onav-scoreboard').addEventListener('click', () => {
  sbAssetId = selectedAsset || allowedAssets()[0]?.id || null;
  setView('scoreboard');
});

byId('analytics-range-preset').addEventListener('change', (event) => {
  analyticsRangePreset = event.target.value;
  if (analyticsRangePreset === 'custom' && !analyticsCustomStart) {
    analyticsCustomStart = relativeDate(selectedDate, -6);
  }
  analyticsSignature = '';
  rootAnalyticsSignature = '';
  render();
  if (isRootOverview()) loadRootAnalytics(true);
  else if (isBranchAdmin()) loadBranchAnalytics(true);
});

byId('range-start-date').addEventListener('change', (event) => {
  const val = event.target.value;
  if (!val || val > selectedDate) {
    event.target.value = analyticsCustomStart || relativeDate(selectedDate, -6);
    return;
  }
  analyticsCustomStart = val;
  analyticsRangePreset = 'custom';
  analyticsSignature = '';
  rootAnalyticsSignature = '';
  if (isRootOverview()) loadRootAnalytics(true);
  else if (isBranchAdmin()) loadBranchAnalytics(true);
});

byId('previous-date').addEventListener('click', () => chooseDate(relativeDate(selectedDate, -1)));
byId('next-date').addEventListener('click', () => chooseDate(relativeDate(selectedDate, 1)));
byId('today').addEventListener('click', () => chooseDate(localDate()));
byId('work-date').addEventListener('change', (event) => chooseDate(event.target.value));
byId('equipment-search').addEventListener('input', () => renderRoster());

byId('roster-filters').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-status-filter]');
  if (!btn) return;
  rosterFilter = btn.dataset.statusFilter;
  renderRoster();
});

byId('equipment-list').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-asset]');
  if (button) selectAsset(button.dataset.asset, true);
});

byId('device').addEventListener('click', (event) => {
  switch (event.target.closest('button')?.id) {
    case 'open-device-scoreboard':
      sbAssetId = selectedAsset;
      setView('scoreboard');
      break;
    case 'stop-timer': stopTimer(); break;
    case 'start-activity': startTimer(); break;
    case 'switch-timer': openDialog('switch'); break;
    case 'add-past': openDialog('manual'); break;
    case 'view-active': {
      const active = activeFor(state, selectedAsset);
      if (active) chooseDate(active.date);
      byId('stop-timer')?.focus();
      break;
    }
  }
});

byId('tab-log').addEventListener('click', () => { recordView = 'log'; render(); });
byId('tab-inputs').addEventListener('click', () => { recordView = 'inputs'; render(); });

byId('record-body').addEventListener('mousedown', (event) => {
  if (event.target.closest('.combo-menu') || event.target.closest('[data-combo-toggle]')) {
    event.preventDefault();
  }
});

byId('record-body').addEventListener('click', (event) => {
  const comboInput = event.target.closest('[data-combo-input]');
  if (comboInput) {
    const wrap = comboInput.closest('.combo-wrap');
    closeAllComboMenus(wrap);
    renderComboMenu(wrap, true);
    return;
  }
  const button = event.target.closest('button');
  if (!button || !isBranchAdmin()) return;
  if (button.hasAttribute('data-combo-toggle')) {
    const wrap = button.closest('.combo-wrap');
    const menu = wrap?.querySelector('.combo-menu');
    const input = wrap?.querySelector('[data-combo-input]');
    if (!wrap || !menu || !input) return;
    if (menu.hidden) {
      closeAllComboMenus(wrap);
      renderComboMenu(wrap, true);
      input.focus();
    } else {
      closeAllComboMenus();
    }
    return;
  }
  if (button.hasAttribute('data-combo-pick')) {
    const wrap = button.closest('.combo-wrap');
    const input = wrap?.querySelector('[data-combo-input]');
    if (input) {
      input.value = button.dataset.comboPick;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    closeAllComboMenus();
    return;
  }
  if (button.hasAttribute('data-combo-add')) {
    const wrap = button.closest('.combo-wrap');
    const input = wrap?.querySelector('[data-combo-input]');
    const kind = wrap?.dataset.comboKind;
    const val = button.dataset.comboAdd;
    if (input) {
      input.value = val;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    closeAllComboMenus();
    if (kind && val) persistBranchOption(kind, val);
    return;
  }
  if (button.id === 'add-product-run') {
    openAddRunDialog();
    return;
  }
  if (button.hasAttribute('data-remove-product')) {
    const form = byId('inputs-form');
    const key = form.dataset.recordKey;
    const current = readProductRuns(form);
    const id = button.closest('.product-run').dataset.runId;
    if (!draftBases.has(key)) draftBases.set(key, state.inputs[key] ?? null);
    drafts.set(key, { productRuns: current.filter((run) => run.id !== id) });
    render();
    return;
  }
  if (button.id === 'add-entry') openDialog('manual');
  if (button.id === 'export-log') exportLog();
  if (button.id === 'reload-inputs') {
    const key = byId('inputs-form').dataset.recordKey;
    drafts.delete(key);
    draftBases.delete(key);
    render();
    syncSaved();
  }
  if (button.dataset.edit && button.closest('td.action-cell')) {
    const entry = state.entries.find((item) => item.id === button.dataset.edit);
    if (entry) openDialog('edit', entry);
  }
});

byId('record-body').addEventListener('focusin', (event) => {
  const comboInput = event.target.closest('[data-combo-input]');
  if (!comboInput) return;
  const wrap = comboInput.closest('.combo-wrap');
  closeAllComboMenus(wrap);
  renderComboMenu(wrap, true);
});

byId('record-body').addEventListener('focusout', (event) => {
  const wrap = event.target.closest('.combo-wrap');
  if (!wrap) return;
  setTimeout(() => {
    if (!wrap.contains(document.activeElement)) {
      const menu = wrap.querySelector('.combo-menu');
      const input = wrap.querySelector('[data-combo-input]');
      if (menu) menu.hidden = true;
      if (input) input.setAttribute('aria-expanded', 'false');
    }
  }, 0);
});

byId('record-body').addEventListener('keydown', (event) => {
  const input = event.target.closest('[data-combo-input]');
  if (!input) return;
  const wrap = input.closest('.combo-wrap');
  const menu = wrap?.querySelector('.combo-menu');
  if (!menu) return;
  if (event.key === 'Escape') {
    closeAllComboMenus();
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (menu.hidden) renderComboMenu(wrap, true);
    const opts = [...menu.querySelectorAll('.combo-option')];
    if (!opts.length) return;
    event.preventDefault();
    const cur = opts.findIndex((el) => el.classList.contains('is-active'));
    const next = event.key === 'ArrowDown'
      ? (cur < opts.length - 1 ? cur + 1 : 0)
      : (cur > 0 ? cur - 1 : opts.length - 1);
    opts.forEach((el, idx) => el.classList.toggle('is-active', idx === next));
    opts[next].scrollIntoView({ block: 'nearest' });
    return;
  }
  if (event.key === 'Enter' && !menu.hidden) {
    const activeOpt = menu.querySelector('.combo-option.is-active') || menu.querySelector('.combo-option.combo-add');
    if (activeOpt) {
      event.preventDefault();
      activeOpt.click();
    }
  }
});

document.addEventListener('mousedown', (event) => {
  if (!event.target.closest('.combo-wrap')) closeAllComboMenus();
});

byId('record-body').addEventListener('input', (event) => {
  const form = event.target.form;
  if (form?.id !== 'inputs-form') return;
  const key = form.dataset.recordKey;
  if (!draftBases.has(key)) draftBases.set(key, state.inputs[key] ?? null);
  const runs = readProductRuns(form);
  drafts.set(key, { productRuns: runs });
  byId('reload-inputs').hidden = false;
  byId('input-status').textContent = 'Unsaved changes';
  byId('inputs-error').hidden = true;
  if (event.target.matches('[data-combo-input]')) {
    const wrap = event.target.closest('.combo-wrap');
    if (wrap) renderComboMenu(wrap, false);
  }
  const row = event.target.closest('.product-run');
  if (row) {
    const idx = [...form.querySelectorAll('.product-run')].indexOf(row);
    const run = runs[idx] ?? {};
    if (event.target.dataset.field === 'name') {
      const cleanName = (run.name ?? '').trim();
      const heading = row.querySelector('[data-run-heading]');
      const badge = row.querySelector('[data-run-badge]');
      if (heading) heading.textContent = cleanName || `Product run ${idx + 1}`;
      if (badge) badge.hidden = !cleanName;
    }
    const { good, quality, idealMin } = runDerivedMetrics(run);
    row.querySelector('[data-good-output]').textContent = whole(good);
    row.querySelector('[data-run-quality]').textContent = percent(quality);
    row.querySelector('[data-run-ideal]').textContent = mins(idealMin);
  }
});

byId('add-run-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isBranchAdmin()) return;
  const name = byId('new-run-name').value.trim();
  const errorEl = byId('add-run-error');
  if (!name || name.length > 80) {
    errorEl.textContent = 'Enter a product run name between 1 and 80 characters.';
    errorEl.hidden = false;
    byId('new-run-name').focus();
    return;
  }
  const form = byId('inputs-form');
  if (!form) {
    byId('add-run-dialog').close();
    return;
  }
  const key = form.dataset.recordKey;
  const current = readProductRuns(form);
  if (!draftBases.has(key)) draftBases.set(key, state.inputs[key] ?? null);
  const nextRun = blankProductRun(name);
  current.push(nextRun);
  drafts.set(key, { productRuns: current });
  byId('add-run-dialog').close();
  render();
  const addedRow = byId('product-runs')?.querySelector(`[data-run-id="${CSS.escape(nextRun.id)}"]`);
  addedRow?.querySelector('[data-field="product"]')?.focus();
});
byId('add-run-cancel').addEventListener('click', () => byId('add-run-dialog').close());
byId('add-run-close').addEventListener('click', () => byId('add-run-dialog').close());

byId('record-body').addEventListener('submit', saveInputs);
byId('report-filter').addEventListener('change', () => renderReport(serverNow()));
byId('export-report').addEventListener('click', exportReport);
byId('print-report').addEventListener('click', () => window.print());

byId('floor-grid').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-open]');
  if (btn) {
    byId('equipment-search').value = '';
    rosterFilter = 'all';
    selectAsset(btn.dataset.open, true);
  }
});

byId('report-rows').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-open]');
  if (button) {
    byId('equipment-search').value = '';
    rosterFilter = 'all';
    selectAsset(button.dataset.open, true);
  }
});

byId('trend-range').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-days]');
  if (!btn) return;
  trendDays = Number(btn.dataset.days);
  loadBranchAnalytics(true);
});

byId('analytics-subnav').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-atab]');
  if (!btn) return;
  setAnalyticsTab(btn.dataset.atab);
});

byId('analytics-scope-asset').addEventListener('change', (event) => {
  analyticsAssetFilter = event.target.value;
  analyticsSignature = '';
  loadBranchAnalytics(true);
});

byId('analytics-scope-branch').addEventListener('change', (event) => {
  analyticsBranchFilter = event.target.value;
  rootAnalyticsSignature = '';
  loadRootAnalytics(true);
});

function collectCollapsibleIds(node, set) {
  if (!node) return;
  if (Array.isArray(node.children) && node.children.length) {
    set.add(node.id);
    for (const c of node.children) collectCollapsibleIds(c, set);
  }
}

byId('tree-expand-all').addEventListener('click', () => {
  treeCollapsed.clear();
  renderReportAnalyticsWidgets();
});
byId('tree-collapse-all').addEventListener('click', () => {
  const root = activeAnalyticsData()?.hierarchy;
  treeCollapsed.clear();
  if (root?.children) {
    for (const c of root.children) collectCollapsibleIds(c, treeCollapsed);
  }
  renderReportAnalyticsWidgets();
});

byId('root-tree-expand').addEventListener('click', () => {
  rootTreeCollapsed.clear();
  renderRootHierarchy();
});
byId('root-tree-collapse').addEventListener('click', () => {
  const root = rootAnalyticsCache?.hierarchy;
  rootTreeCollapsed.clear();
  if (root?.children) {
    for (const c of root.children) collectCollapsibleIds(c, rootTreeCollapsed);
  }
  renderRootHierarchy();
});

// Advanced Analytics Built-In View Picker & Chart controls
byId('adv-view-trigger').addEventListener('click', () => {
  const menu = byId('adv-view-menu');
  const open = menu.hidden;
  menu.hidden = !open;
  byId('adv-view-trigger').setAttribute('aria-expanded', String(open));
  if (open) {
    byId('adv-view-search').value = advSearchQuery;
    byId('adv-view-search').focus();
  }
});

byId('adv-view-search').addEventListener('input', (event) => {
  advSearchQuery = event.target.value;
  renderReportAnalyticsWidgets();
});

document.addEventListener('mousedown', (event) => {
  const picker = byId('adv-view-picker');
  const menu = byId('adv-view-menu');
  if (picker && menu && !menu.hidden && !picker.contains(event.target)) {
    menu.hidden = true;
    byId('adv-view-trigger').setAttribute('aria-expanded', 'false');
  }
});

byId('adv-granularity').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-gran]');
  if (!btn) return;
  advGranularity = btn.dataset.gran;
  renderReportAnalyticsWidgets();
});

byId('adv-chart-style').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-style]');
  if (!btn) return;
  advChartStyle = btn.dataset.style;
  renderReportAnalyticsWidgets();
});

// Downtime Pareto & Top Losses controls
byId('pareto-scope').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-scope]');
  if (!btn) return;
  paretoScope = btn.dataset.scope;
  renderReportAnalyticsWidgets();
});

byId('pareto-phase').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-phase]');
  if (!btn) return;
  paretoPhase = btn.dataset.phase;
  renderReportAnalyticsWidgets();
});

byId('toploss-phase').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-loss-phase]');
  if (!btn) return;
  topLossPhase = btn.dataset.lossPhase;
  renderReportAnalyticsWidgets();
});

// Multi-Line Plant Timeline controls
byId('timeline-scope-filter').addEventListener('change', (event) => {
  timelineScope = event.target.value;
  renderTimelineView();
});
byId('tl-zoom-in').addEventListener('click', () => {
  timelineZoom = Math.min(6, timelineZoom * 1.5);
  renderTimelineView();
});
byId('tl-zoom-out').addEventListener('click', () => {
  timelineZoom = Math.max(1, timelineZoom / 1.5);
  if (timelineZoom <= 1.01) { timelineZoom = 1; timelinePan = 0; }
  renderTimelineView();
});
byId('tl-pan-left').addEventListener('click', () => {
  timelinePan = Math.max(0, timelinePan - 0.2);
  renderTimelineView();
});
byId('tl-pan-right').addEventListener('click', () => {
  timelinePan = Math.min(1, timelinePan + 0.2);
  renderTimelineView();
});
byId('tl-zoom-reset').addEventListener('click', () => {
  timelineZoom = 1;
  timelinePan = 0;
  timelineSelectedSeg = null;
  renderTimelineView();
});

// Shop-Floor Andon Scoreboard controls
byId('sb-machine').addEventListener('change', (event) => {
  sbAssetId = event.target.value;
  selectedAsset = sbAssetId;
  renderScoreboard(serverNow());
});

byId('sb-autocycle').addEventListener('change', (event) => {
  sbAutoCycle = event.target.checked;
  syncAutoCycleTimer();
});

byId('sb-fullscreen').addEventListener('click', async () => {
  const stage = byId('andon-stage');
  if (!stage) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch {
    notify('Fullscreen mode is blocked by this browser window.', true);
  }
});

byId('sb-quick-actions').addEventListener('click', (event) => {
  const id = event.target.closest('button')?.id;
  if (id === 'sb-start-timer') startTimer();
  if (id === 'sb-stop-timer') stopTimer();
  if (id === 'sb-switch-timer') openDialog('switch');
});

// Interactive Pivot Table controls
byId('pivot-row-dim').addEventListener('change', (event) => {
  pivotRowDim = event.target.value;
  pivotCollapsed.clear();
  renderReportAnalyticsWidgets();
});

byId('pivot-col-dim').addEventListener('change', (event) => {
  pivotColDim = event.target.value;
  renderReportAnalyticsWidgets();
});

byId('pivot-measures').addEventListener('change', () => {
  const checked = [...byId('pivot-measures').querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value);
  pivotMeasures = checked.length ? checked : ['oee'];
  renderReportAnalyticsWidgets();
});

byId('pivot-include-totals').addEventListener('change', (event) => {
  pivotIncludeTotals = event.target.checked;
  renderReportAnalyticsWidgets();
});

byId('pivot-export').addEventListener('click', exportPivotCsv);

byId('root-trend-range').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-days]');
  if (!btn) return;
  rootTrendDays = Number(btn.dataset.days);
  loadRootTrends(true);
});

byId('activity-chips').addEventListener('click', (event) => {
  const chip = event.target.closest('button[data-activity-chip]');
  if (chip) selectActivityType(chip.dataset.activityChip);
});

byId('activity-type').addEventListener('change', (event) => selectActivityType(event.target.value));
byId('activity-form').addEventListener('submit', saveActivity);
byId('dialog-cancel').addEventListener('click', () => byId('activity-dialog').close());
byId('dialog-close').addEventListener('click', () => byId('activity-dialog').close());
byId('delete-entry').addEventListener('click', deleteEntry);

byId('add-equipment').addEventListener('click', () => openEquipmentDialog(null));
byId('equipment-form').addEventListener('submit', saveEquipment);
byId('equipment-cancel').addEventListener('click', () => byId('equipment-dialog').close());
byId('equipment-close').addEventListener('click', () => byId('equipment-dialog').close());
byId('equipment-rows').addEventListener('click', (event) => {
  if (!event.target.closest('td.action-cell')) return;
  const editId = event.target.closest('button[data-edit-equipment]')?.dataset.editEquipment;
  if (editId) {
    const found = assets.find((item) => item.id === editId);
    if (found) openEquipmentDialog(found);
    return;
  }
  const delId = event.target.closest('button[data-delete-equipment]')?.dataset.deleteEquipment;
  if (delId) deleteEquipment(delId);
});

/* ── 3-Step New Branch Onboarding Wizard (No Defaults) ────────────── */
let wizardStep = 1;
let wizardBranchIdEdited = false;
let wizardMachines = [];
let wizardOperators = [];

function blankWizardMachine() {
  return { key: crypto.randomUUID(), name: '', code: '', group: 'Production', unit: '' };
}

function blankWizardOperator() {
  return { key: crypto.randomUUID(), username: '', displayName: '', password: '', enabled: true, machineCodes: [] };
}

function slugBranchId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 31);
}

function showBranchError(message) {
  const err = byId('branch-error');
  err.textContent = message;
  err.hidden = !message;
}

function syncWizardMachinesFromDom() {
  const rows = [...byId('wizard-machines').querySelectorAll('[data-wmachine]')];
  if (!rows.length) return;
  wizardMachines = rows.map((row) => ({
    key: row.dataset.wmachine,
    name: row.querySelector('[data-wm="name"]').value,
    code: row.querySelector('[data-wm="code"]').value.trim().toUpperCase(),
    group: row.querySelector('[data-wm="group"]').value,
    unit: row.querySelector('[data-wm="unit"]').value,
  }));
}

function syncWizardOperatorsFromDom() {
  const rows = [...byId('wizard-operators').querySelectorAll('[data-wop]')];
  if (!rows.length) return;
  wizardOperators = rows.map((row) => ({
    key: row.dataset.wop,
    username: row.querySelector('[data-wo="username"]').value,
    displayName: row.querySelector('[data-wo="displayName"]').value,
    password: row.querySelector('[data-wo="password"]').value,
    enabled: row.querySelector('[data-wo="enabled"]').checked,
    machineCodes: [...row.querySelectorAll('input[data-wo-machine]:checked')].map((cb) => cb.value),
  }));
}

function renderWizardMachines() {
  byId('wizard-machines').innerHTML = wizardMachines.map((m, idx) => `
    <div class="wizard-item" data-wmachine="${escapeHtml(m.key)}">
      <div class="wizard-item-head">
        <strong>Machine ${idx + 1}</strong>
        <button type="button" class="button sm danger" data-remove-wmachine="${escapeHtml(m.key)}" ${wizardMachines.length <= 1 ? 'disabled' : ''}>Remove</button>
      </div>
      <div class="wizard-machine-grid">
        <label class="field">Machine name
          <input data-wm="name" maxlength="80" value="${escapeHtml(m.name)}" placeholder="e.g. Extruder Line 1" required>
        </label>
        <label class="field">Machine ID
          <input data-wm="code" maxlength="32" value="${escapeHtml(m.code)}" placeholder="e.g. EX-01" required>
        </label>
        <label class="field">Group
          <select data-wm="group">
            <option value="Production" ${m.group === 'Production' ? 'selected' : ''}>Production</option>
            <option value="Packaging" ${m.group === 'Packaging' ? 'selected' : ''}>Packaging</option>
            <option value="Other" ${m.group === 'Other' ? 'selected' : ''}>Other</option>
          </select>
        </label>
        <label class="field">Output unit
          <input data-wm="unit" maxlength="30" value="${escapeHtml(m.unit)}" placeholder="e.g. units" required>
        </label>
      </div>
    </div>`).join('');
}

function renderWizardOperators() {
  const validCodes = new Set(wizardMachines.map((m) => m.code.trim().toUpperCase()).filter(Boolean));
  wizardOperators.forEach((op) => {
    op.machineCodes = op.machineCodes.filter((c) => validCodes.has(c));
    if (!op.machineCodes.length && wizardMachines.length === 1 && wizardMachines[0].code.trim()) {
      op.machineCodes = [wizardMachines[0].code.trim().toUpperCase()];
    }
  });

  byId('wizard-operators').innerHTML = wizardOperators.map((op, idx) => `
    <div class="wizard-item" data-wop="${escapeHtml(op.key)}">
      <div class="wizard-item-head">
        <strong>Operator ${idx + 1}</strong>
        <button type="button" class="button sm danger" data-remove-wop="${escapeHtml(op.key)}" ${wizardOperators.length <= 1 ? 'disabled' : ''}>Remove</button>
      </div>
      <div class="wizard-operator-grid">
        <label class="field">Username
          <input data-wo="username" maxlength="32" autocapitalize="off" value="${escapeHtml(op.username)}" placeholder="e.g. galle-op1" required>
        </label>
        <label class="field">Display name
          <input data-wo="displayName" maxlength="60" value="${escapeHtml(op.displayName)}" placeholder="e.g. Shift A Operator" required>
        </label>
        <label class="field">Password
          <input data-wo="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" value="${escapeHtml(op.password)}" placeholder="At least 10 characters">
        </label>
      </div>
      <div class="wizard-assign-box">
        <div class="wizard-item-head">
          <span class="field" style="font-size:12px">Assigned branch machines</span>
          <label class="check-field" style="font-size:12.5px"><input type="checkbox" data-wo="enabled" ${op.enabled ? 'checked' : ''}>Allow sign-in</label>
        </div>
        <div class="wizard-assign-chips">
          ${wizardMachines.map((m) => {
            const code = m.code.trim().toUpperCase();
            return `<label class="wizard-assign-chip">
              <input type="checkbox" data-wo-machine value="${escapeHtml(code)}" ${op.machineCodes.includes(code) ? 'checked' : ''}>
              <span>${escapeHtml(m.name.trim() || code)} <span class="mono">(${escapeHtml(code)})</span></span>
            </label>`;
          }).join('')}
        </div>
      </div>
    </div>`).join('');

  const bName = byId('branch-name').value.trim() || 'New branch';
  const bId = byId('branch-id').value.trim().toLowerCase();
  byId('wizard-summary').textContent = `Ready to create "${bName}" (${bId}) with ${wizardMachines.length} custom ${wizardMachines.length === 1 ? 'machine' : 'machines'} and ${wizardOperators.length} ${wizardOperators.length === 1 ? 'operator' : 'operators'}. Time tracking and OEE logs will be completely isolated to this branch.`;
}

function validateWizardStep1() {
  const name = byId('branch-name').value.trim();
  const id = byId('branch-id').value.trim().toLowerCase();
  const username = byId('branch-username').value.trim().toLowerCase();
  const password = byId('branch-password').value;
  if (!name || name.length > 80) return 'Enter a branch name (up to 80 characters).';
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id)) return 'Use a branch ID with 2–31 lowercase letters, numbers, or hyphens.';
  if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)) return 'Use 3–32 letters, numbers, underscores, or hyphens for the sub-admin username.';
  if (!password || password.length < 10 || password.length > 128 || !password.trim()) return 'Enter a sub-admin password of 10–128 characters.';
  return '';
}

function validateWizardStep2() {
  syncWizardMachinesFromDom();
  if (!wizardMachines.length) return 'Add at least one machine for this branch.';
  const seen = new Set();
  for (let i = 0; i < wizardMachines.length; i++) {
    const m = wizardMachines[i];
    const name = m.name.trim();
    const code = m.code.trim().toUpperCase();
    const unit = m.unit.trim().toLowerCase();
    if (!name || name.length > 80) return `Enter a name for Machine ${i + 1}.`;
    if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)) return `Enter a valid Machine ID for Machine ${i + 1} (letters, numbers, hyphens, or underscores).`;
    if (seen.has(code)) return `Machine ID "${code}" is duplicated. Each machine in a branch needs a unique ID.`;
    seen.add(code);
    if (!['Production', 'Packaging', 'Other'].includes(m.group)) return `Choose a valid group for Machine ${i + 1}.`;
    if (!/^[a-z][a-z -]{0,29}$/.test(unit)) return `Enter a valid output unit for Machine ${i + 1} (letters, spaces, or hyphens, e.g. units or packs).`;
  }
  return '';
}

function validateWizardStep3() {
  syncWizardOperatorsFromDom();
  if (!wizardOperators.length) return 'Add at least one operator for this branch.';
  const subAdmin = byId('branch-username').value.trim().toLowerCase();
  const seen = new Set([subAdmin]);
  for (let i = 0; i < wizardOperators.length; i++) {
    const op = wizardOperators[i];
    const username = op.username.trim().toLowerCase();
    const displayName = op.displayName.trim();
    if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)) return `Enter a valid username for Operator ${i + 1} (3–32 letters, numbers, underscores, or hyphens).`;
    if (seen.has(username)) return `Username "${username}" is duplicated in this branch setup.`;
    seen.add(username);
    if (!displayName || displayName.length > 60) return `Enter a display name for Operator ${i + 1}.`;
    if (op.enabled && (!op.password || op.password.length < 10 || !op.password.trim())) return `Enter a password (at least 10 characters) for Operator ${i + 1}, or uncheck Allow sign-in.`;
    if (op.enabled && !op.machineCodes.length) return `Assign at least one machine to Operator ${i + 1}.`;
  }
  return '';
}

function setWizardStep(step) {
  wizardStep = step;
  showBranchError('');
  for (const s of [1, 2, 3]) {
    byId(`branch-step-${s}`).hidden = s !== step;
    const btn = byId('wizard-steps').querySelector(`[data-step="${s}"]`);
    btn.classList.toggle('is-done', s < step);
    if (s === step) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  }
  byId('branch-back').hidden = step === 1;
  byId('branch-next').hidden = step === 3;
  byId('branch-save').hidden = step !== 3;
  if (step === 1) byId('branch-next').textContent = 'Next: Machine info';
  if (step === 2) {
    byId('branch-next').textContent = 'Next: Operator info';
    renderWizardMachines();
    byId('wizard-machines').querySelector('[data-wm="name"]')?.focus();
  }
  if (step === 3) {
    renderWizardOperators();
    byId('wizard-operators').querySelector('[data-wo="username"]')?.focus();
  }
}

function openBranchWizard() {
  if (!isRoot()) return;
  byId('branch-form').reset();
  wizardBranchIdEdited = false;
  wizardMachines = [blankWizardMachine()];
  wizardOperators = [blankWizardOperator()];
  setWizardStep(1);
  byId('branch-dialog').showModal();
  byId('branch-name').focus();
}

byId('add-branch').addEventListener('click', openBranchWizard);
byId('branch-cancel').addEventListener('click', () => byId('branch-dialog').close());
byId('branch-close').addEventListener('click', () => byId('branch-dialog').close());

byId('branch-name').addEventListener('input', (event) => {
  if (!wizardBranchIdEdited) byId('branch-id').value = slugBranchId(event.target.value);
});
byId('branch-id').addEventListener('input', () => { wizardBranchIdEdited = true; });

byId('wizard-steps').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-step]');
  if (!btn) return;
  const target = Number(btn.dataset.step);
  if (target < wizardStep) {
    if (wizardStep === 2) syncWizardMachinesFromDom();
    if (wizardStep === 3) syncWizardOperatorsFromDom();
    setWizardStep(target);
    return;
  }
  if (target > wizardStep) {
    if (wizardStep === 1) {
      const err1 = validateWizardStep1();
      if (err1) { showBranchError(err1); return; }
      if (target === 2) { setWizardStep(2); return; }
    }
    const err2 = validateWizardStep2();
    if (err2) { showBranchError(err2); return; }
    setWizardStep(target);
  }
});

byId('branch-back').addEventListener('click', () => {
  if (wizardStep === 2) syncWizardMachinesFromDom();
  if (wizardStep === 3) syncWizardOperatorsFromDom();
  setWizardStep(Math.max(1, wizardStep - 1));
});

byId('branch-next').addEventListener('click', () => {
  if (wizardStep === 1) {
    const err = validateWizardStep1();
    if (err) { showBranchError(err); return; }
    setWizardStep(2);
  } else if (wizardStep === 2) {
    const err = validateWizardStep2();
    if (err) { showBranchError(err); return; }
    setWizardStep(3);
  }
});

byId('wizard-add-machine').addEventListener('click', () => {
  syncWizardMachinesFromDom();
  wizardMachines.push(blankWizardMachine());
  renderWizardMachines();
  const last = byId('wizard-machines').lastElementChild;
  last?.querySelector('[data-wm="name"]')?.focus();
});

byId('wizard-machines').addEventListener('click', (event) => {
  const key = event.target.closest('button[data-remove-wmachine]')?.dataset.removeWmachine;
  if (!key || wizardMachines.length <= 1) return;
  syncWizardMachinesFromDom();
  wizardMachines = wizardMachines.filter((m) => m.key !== key);
  renderWizardMachines();
});

byId('wizard-add-operator').addEventListener('click', () => {
  syncWizardOperatorsFromDom();
  wizardOperators.push(blankWizardOperator());
  renderWizardOperators();
  const last = byId('wizard-operators').lastElementChild;
  last?.querySelector('[data-wo="username"]')?.focus();
});

byId('wizard-operators').addEventListener('click', (event) => {
  const key = event.target.closest('button[data-remove-wop]')?.dataset.removeWop;
  if (!key || wizardOperators.length <= 1) return;
  syncWizardOperatorsFromDom();
  wizardOperators = wizardOperators.filter((op) => op.key !== key);
  renderWizardOperators();
});

byId('branch-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (wizardStep < 3) {
    byId('branch-next').click();
    return;
  }
  const err1 = validateWizardStep1();
  if (err1) { setWizardStep(1); showBranchError(err1); return; }
  const err2 = validateWizardStep2();
  if (err2) { setWizardStep(2); showBranchError(err2); return; }
  const err3 = validateWizardStep3();
  if (err3) { showBranchError(err3); return; }

  showBranchError('');
  const saveBtn = byId('branch-save');
  saveBtn.disabled = true;
  try {
    const result = await api('/api/root/branches', {
      name: byId('branch-name').value.trim(),
      id: byId('branch-id').value.trim().toLowerCase(),
      username: byId('branch-username').value.trim().toLowerCase(),
      password: byId('branch-password').value,
      machines: wizardMachines.map((m) => ({
        code: m.code.trim().toUpperCase(),
        name: m.name.trim(),
        group: m.group,
        unit: m.unit.trim().toLowerCase(),
      })),
      operators: wizardOperators.map((op) => ({
        username: op.username.trim().toLowerCase(),
        displayName: op.displayName.trim(),
        password: op.password,
        enabled: op.enabled,
        machineCodes: op.machineCodes,
      })),
    });
    byId('branch-dialog').close();
    rootTrendsSignature = '';
    await syncSaved(true);
    notify(`${result.branch.name} created with ${result.branch.machines.length} machines and ${result.branch.operatorsCount} operators.`);
  } catch (failure) {
    showBranchError(failure.message);
  } finally {
    saveBtn.disabled = false;
  }
});

byId('root-view').addEventListener('click', (event) => {
  const detailId = event.target.closest('button[data-branch]')?.dataset.branch;
  if (detailId) openBranchDetail(detailId);
});

byId('branch-detail-close').addEventListener('click', () => byId('branch-detail-dialog').close());
byId('branch-detail-cancel').addEventListener('click', () => byId('branch-detail-dialog').close());
byId('request-branch-delete').addEventListener('click', async () => {
  if (!openedBranch || !window.confirm(`Request deletion approval from ${openedBranch.name}?`)) return;
  try {
    await api('/api/root/request-delete-branch', { id: openedBranch.id });
    byId('branch-detail-dialog').close();
    await syncSaved(true);
    notify('Deletion approval requested from the sub-admin.');
  } catch (error) { notify(error.message, true); }
});
byId('delete-branch').addEventListener('click', async () => {
  if (!openedBranch || !window.confirm(`Delete ${openedBranch.name} and all its data permanently?`)) return;
  try {
    await api('/api/root/delete-branch', { id: openedBranch.id });
    byId('branch-detail-dialog').close();
    rootTrendsSignature = '';
    await syncSaved(true);
    notify('Branch deleted.');
  } catch (error) { notify(error.message, true); }
});
byId('approve-branch-delete').addEventListener('click', async () => {
  if (!window.confirm('Approve permanent deletion of this branch?')) return;
  try {
    await api('/api/branch/approve-delete', {});
    await syncSaved(true);
    notify('Branch deletion approved.');
  } catch (error) { notify(error.message, true); }
});

byId('add-operator').addEventListener('click', () => openAccount());
byId('operator-rows').addEventListener('click', (event) => {
  if (!event.target.closest('td.action-cell')) return;
  const delUsername = event.target.closest('button[data-delete-operator]')?.dataset.deleteOperator;
  if (delUsername) {
    deleteOperator(delUsername);
    return;
  }
  const username = event.target.closest('button[data-account]')?.dataset.account;
  const account = accountList.find((item) => item.username === username);
  if (account) openAccount(account);
});
byId('delete-operator').addEventListener('click', () => {
  if (editedAccount?.role === 'operator') deleteOperator(editedAccount.username);
});
byId('operator-role').addEventListener('change', syncOperatorRoleFields);
byId('operator-enabled').addEventListener('change', syncOperatorRoleFields);
byId('operator-form').addEventListener('submit', saveAccount);
byId('operator-cancel').addEventListener('click', () => byId('operator-dialog').close());
byId('operator-close').addEventListener('click', () => byId('operator-dialog').close());

byId('choose-import').addEventListener('click', () => byId('import-backup').click());
byId('import-backup').addEventListener('change', (event) => importBackup(event.target));

window.addEventListener('pageshow', (event) => { if (event.persisted) bootstrap(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncSaved(); tick(); } });

buildMetrics();
bootstrap();
setInterval(tick, 500);
setInterval(() => { if (!document.hidden) syncSaved(); }, 3_000);
