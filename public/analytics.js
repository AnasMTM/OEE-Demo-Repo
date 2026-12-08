'use strict';

(function initOeeModules(global) {
  const BLANK = '—';
  const CHANGEOVER_TYPES = new Set(['changeover', 'setup', 'startup']);
  const intFmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const dec1Fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const pct1Fmt = new Intl.NumberFormat(undefined, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function esc(value) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value ?? '').replace(/[&<>"']/g, (ch) => map[ch]);
  }

  function two(n) { return String(Math.floor(Math.abs(n))).padStart(2, '0'); }

  function hmsText(minutes) {
    if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return BLANK;
    const neg = minutes < -0.008;
    const totalSec = Math.round(Math.abs(minutes) * 60);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${neg ? '-' : ''}${h}:${two(m)}:${two(s)}`;
  }

  function hmsShort(ms) {
    if (ms === null || ms === undefined || !Number.isFinite(ms)) return '0:00';
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
  }

  function hmsCompact(minutes) {
    if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes <= 0) return '0m 00s';
    const totalSec = Math.round(minutes * 60);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}h ${m}m ${two(s)}s`;
    return `${m}m ${two(s)}s`;
  }

  function cycleSecText(seconds) {
    if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return BLANK;
    const wholeMin = Math.floor(seconds / 60);
    const remSec = seconds - wholeMin * 60;
    return `0:${two(wholeMin)}:${remSec < 10 ? '0' : ''}${remSec.toFixed(2)}`;
  }

  function pct(val) {
    if (val === null || val === undefined || !Number.isFinite(val)) return BLANK;
    return pct1Fmt.format(val);
  }

  function num(val) {
    if (val === null || val === undefined || !Number.isFinite(val)) return BLANK;
    return intFmt.format(Math.round(val));
  }

  function pph(val) {
    if (val === null || val === undefined || !Number.isFinite(val)) return BLANK;
    return `${dec1Fmt.format(val)} PPH`;
  }

  function tierFor(value, { goodMin = 0.85, warnMin = 0.65, invert = false } = {}) {
    if (value === null || value === undefined || !Number.isFinite(value)) return 'tier-none';
    if (invert) {
      if (value <= goodMin) return 'tier-good';
      if (value <= warnMin) return 'tier-warn';
      return 'tier-low';
    }
    if (value >= goodMin) return 'tier-good';
    if (value >= warnMin) return 'tier-warn';
    return 'tier-low';
  }

  function pillBar(value, opts) {
    return `<span class="kpi-pill-bar ${tierFor(value, opts)}" aria-hidden="true"></span>`;
  }

  function classifyLocalEntry(activity, inside) {
    if (activity === 'production') return { state: 'running', phase: 'production', label: 'Running Normally' };
    if (CHANGEOVER_TYPES.has(activity)) return { state: 'changeover', phase: 'changeover', label: 'Changeover' };
    if (inside) return { state: 'planned', phase: 'planned', label: 'Planned Stop' };
    return { state: 'down', phase: 'unplanned', label: 'Down' };
  }

  function computeTrendDelta(current, previous, higherIsBetter = true) {
    if (current === null || current === undefined || previous === null || previous === undefined || !Number.isFinite(current) || !Number.isFinite(previous)) {
      return { deltaPct: null, dir: 'neutral', text: 'Trend —' };
    }
    if (Math.abs(previous) < 1e-9) {
      if (Math.abs(current) < 1e-9) return { deltaPct: 0, dir: 'neutral', text: 'Trend 0.0%' };
      return { deltaPct: null, dir: higherIsBetter ? 'good' : 'bad', text: 'New' };
    }
    const delta = (current - previous) / Math.abs(previous);
    const sign = delta > 0 ? '+' : '';
    const clamped = Math.max(-9.99, Math.min(9.99, delta));
    const isGood = Math.abs(delta) < 0.005 ? 'neutral' : ((delta > 0) === higherIsBetter ? 'good' : 'bad');
    return { deltaPct: delta, dir: isGood, text: `Trend ${sign}${(clamped * 100).toFixed(1)}%` };
  }

  function linearRegression(ys) {
    const pts = [];
    ys.forEach((y, i) => {
      if (y !== null && y !== undefined && Number.isFinite(y)) pts.push({ x: i, y });
    });
    if (pts.length < 2) return null;
    const n = pts.length;
    let sumX = 0; let sumY = 0; let sumXY = 0; let sumXX = 0;
    for (const p of pts) {
      sumX += p.x; sumY += p.y; sumXY += p.x * p.y; sumXX += p.x * p.x;
    }
    const denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) < 1e-9) return null;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    return {
      at: (x) => intercept + slope * x,
      slope,
      intercept,
    };
  }

  function sparklineSvg(values) {
    const clean = values.map((v) => (v !== null && v !== undefined && Number.isFinite(v) ? v : null));
    const nums = clean.filter((v) => v !== null);
    const W = 68;
    const H = 24;
    if (!nums.length) {
      return `<svg class="spark-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="2" y1="${H - 4}" x2="${W - 2}" y2="${H - 4}" stroke="var(--line-strong)" stroke-width="1.2" stroke-dasharray="2 2"/></svg>`;
    }
    const min = Math.min(0, ...nums);
    const max = Math.max(...nums, min + 1e-6);
    const pad = 2;
    const pts = [];
    clean.forEach((v, idx) => {
      if (v === null) return;
      const x = clean.length === 1 ? W / 2 : pad + (idx / (clean.length - 1)) * (W - pad * 2);
      const y = H - pad - ((v - min) / (max - min)) * (H - pad * 2 - 2);
      pts.push({ x, y });
    });
    if (pts.length === 1) {
      return `<svg class="spark-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><circle cx="${pts[0].x.toFixed(1)}" cy="${pts[0].y.toFixed(1)}" r="2.6" fill="var(--spark-stroke)"/></svg>`;
    }
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${H - 1} L${pts[0].x.toFixed(1)},${H - 1} Z`;
    return `<svg class="spark-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path d="${areaD}" fill="var(--spark-fill)"/>
      <path d="${lineD}" fill="none" stroke="var(--spark-stroke)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  }

  function formatMetricValue(val, fmt) {
    if (val === null || val === undefined || !Number.isFinite(val)) return BLANK;
    switch (fmt) {
      case 'pct': return pct(val);
      case 'hms': return hmsText(val);
      case 'int': return num(val);
      case 'pph': return pph(val);
      case 'sec': return cycleSecText(val);
      default: return String(val);
    }
  }

  /* ── Built-In Views Catalog (Vorne XL Advanced Analytics) ─────────── */
  const BUILT_IN_VIEWS = [
    {
      id: 'production_overview',
      group: 'Built-In Views',
      name: 'Production Overview',
      kpis: [
        { id: 'oee', label: 'OEE', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.oee, pt: (d) => d.oee, hr: (h) => h.availability },
        { id: 'inCount', label: 'In Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.inCount, pt: (d) => d.produced, hr: null },
        { id: 'goodCount', label: 'Good Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.goodCount, pt: (d) => d.good, hr: null },
        { id: 'runMinutes', label: 'Run Time', fmt: 'hms', higherIsBetter: true, sum: (s) => s.runMinutes, pt: (d) => d.runMinutes, hr: (h) => h.runMinutes },
        { id: 'downMinutes', label: 'Down Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.downMinutes, pt: (d) => d.unplannedDowntime, hr: (h) => h.downMinutes },
        { id: 'plannedStopMinutes', label: 'Planned Stop Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.plannedStopMinutes, pt: (d) => d.plannedDowntime, hr: (h) => h.plannedMinutes },
      ],
    },
    {
      id: 'target_overview',
      group: 'Built-In Views',
      name: 'Target Overview',
      kpis: [
        { id: 'efficiency', label: 'Efficiency', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.efficiency, pt: (d) => d.efficiency, hr: null },
        { id: 'goalCount', label: 'Goal Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.goalCount, pt: (d) => d.target, hr: null },
        { id: 'actualCount', label: 'Actual Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.actualCount, pt: (d) => d.produced, hr: null },
        { id: 'goodCountLeft', label: 'Good Count Left', fmt: 'int', higherIsBetter: false, sum: (s) => s.goodCountLeft, pt: (d) => d.target > 0 ? Math.max(0, d.target - d.good) : null, hr: null },
        { id: 'countVariance', label: 'Count Variance', fmt: 'int', higherIsBetter: true, sum: (s) => s.countVariance, pt: (d) => d.target > 0 ? d.produced - d.target : null, hr: null },
        { id: 'quality', label: 'Quality', fmt: 'pct', higherIsBetter: true, sum: (s) => s.quality, pt: (d) => d.quality, hr: null },
      ],
    },
    {
      id: 'counts_quality',
      group: 'Counters & Cycles',
      name: 'Counts & Rejects',
      kpis: [
        { id: 'inCount', label: 'In Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.inCount, pt: (d) => d.produced, hr: null },
        { id: 'goodCount', label: 'Good Count', fmt: 'int', higherIsBetter: true, sum: (s) => s.goodCount, pt: (d) => d.good, hr: null },
        { id: 'rejectCount', label: 'Reject Count', fmt: 'int', higherIsBetter: false, sum: (s) => s.rejectCount, pt: (d) => d.rejected, hr: null },
        { id: 'percentGood', label: 'Percent Good', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.percentGood, pt: (d) => d.quality, hr: null },
        { id: 'percentReject', label: 'Percent Reject', fmt: 'pct', higherIsBetter: false, sum: (s) => s.percentReject, pt: (d) => d.produced > 0 ? d.rejected / d.produced : null, hr: null },
        { id: 'rejectLossMinutes', label: 'Reject Lost Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.rejectLossMinutes ?? 0, pt: (d) => d.rejectLossMinutes, hr: null },
      ],
    },
    {
      id: 'cycles_speed',
      group: 'Counters & Cycles',
      name: 'Cycles & Speed',
      kpis: [
        { id: 'performance', label: 'Performance', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.performance, pt: (d) => d.performance, hr: null },
        { id: 'inSpeedPph', label: 'In Speed (PPH)', fmt: 'pph', higherIsBetter: true, sum: (s) => s.inSpeedPph, pt: (d) => d.inSpeedPph, hr: null },
        { id: 'goodSpeedPph', label: 'Good Speed (PPH)', fmt: 'pph', higherIsBetter: true, sum: (s) => s.goodSpeedPph, pt: (d) => d.goodSpeedPph, hr: null },
        { id: 'idealCycleSeconds', label: 'Ideal Cycle Time', fmt: 'sec', higherIsBetter: false, sum: (s) => s.idealCycleSeconds, pt: null, hr: null },
        { id: 'avgCycleSeconds', label: 'Avg. Cycle Time', fmt: 'sec', higherIsBetter: false, sum: (s) => s.avgCycleSeconds, pt: null, hr: null },
        { id: 'cycleLostMinutes', label: 'Cycle Lost Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.cycleLostMinutes, pt: (d) => d.cycleLostMinutes, hr: null },
      ],
    },
    {
      id: 'production_time',
      group: 'Time & Reliability',
      name: 'Production Time & MTBF',
      kpis: [
        { id: 'availability', label: 'Availability', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.availability, pt: (d) => d.availability, hr: (h) => h.availability },
        { id: 'runMinutes', label: 'Run Time', fmt: 'hms', higherIsBetter: true, sum: (s) => s.runMinutes, pt: (d) => d.runMinutes, hr: (h) => h.runMinutes },
        { id: 'downMinutes', label: 'Down Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.downMinutes, pt: (d) => d.unplannedDowntime, hr: (h) => h.downMinutes },
        { id: 'plannedStopMinutes', label: 'Planned Stop', fmt: 'hms', higherIsBetter: false, sum: (s) => s.plannedStopMinutes, pt: (d) => d.plannedDowntime, hr: (h) => h.plannedMinutes },
        { id: 'mtbfMinutes', label: 'MTBF', fmt: 'hms', higherIsBetter: true, sum: (s) => s.mtbfMinutes, pt: (d) => d.mtbfMinutes, hr: null },
        { id: 'mttrMinutes', label: 'MTTR', fmt: 'hms', higherIsBetter: false, sum: (s) => s.mttrMinutes, pt: (d) => d.mttrMinutes, hr: null },
      ],
    },
    {
      id: 'oee_factors',
      group: 'OEE & Losses',
      name: 'OEE Factors & Lost Time',
      kpis: [
        { id: 'oee', label: 'OEE', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.oee, pt: (d) => d.oee, hr: (h) => h.availability },
        { id: 'availability', label: 'Availability', fmt: 'pct', higherIsBetter: true, sum: (s) => s.availability, pt: (d) => d.availability, hr: (h) => h.availability },
        { id: 'performance', label: 'Performance', fmt: 'pct', higherIsBetter: true, sum: (s) => s.performance, pt: (d) => d.performance, hr: null },
        { id: 'quality', label: 'Quality', fmt: 'pct', higherIsBetter: true, sum: (s) => s.quality, pt: (d) => d.quality, hr: null },
        { id: 'oeeLostMinutes', label: 'OEE Lost Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.oeeLostMinutes, pt: (d) => d.oeeLostMinutes, hr: (h) => h.downtimeMinutes },
        { id: 'downtimeMinutes', label: 'Total Down Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.downtimeMinutes, pt: (d) => d.downtime, hr: (h) => h.downtimeMinutes },
      ],
    },
    {
      id: 'six_big_losses',
      group: 'OEE & Losses',
      name: 'Six Big Losses',
      kpis: [
        { id: 'breakdownMinutes', label: 'Breakdown Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.breakdownMinutes ?? 0, pt: (d) => d.breakdownMinutes, hr: (h) => h.downMinutes },
        { id: 'changeoverMinutes', label: 'Changeover Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.changeoverMinutes ?? 0, pt: (d) => d.changeoverMinutes, hr: (h) => h.changeoverMinutes },
        { id: 'plannedStopLoss', label: 'Planned Stop Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.plannedStopMinutes ?? 0, pt: (d) => d.plannedStopLossMinutes, hr: (h) => h.plannedMinutes },
        { id: 'smallStopMinutes', label: 'Small Stop Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.smallStopMinutes ?? 0, pt: (d) => d.smallStopMinutes, hr: null },
        { id: 'speedLossMinutes', label: 'Speed / Cycle Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.speedLossMinutes ?? 0, pt: (d) => d.speedLossMinutes, hr: null },
        { id: 'rejectLossMinutes', label: 'Reject Loss', fmt: 'hms', higherIsBetter: false, sum: (s) => s.sixBigLosses?.rejectLossMinutes ?? 0, pt: (d) => d.rejectLossMinutes, hr: null },
      ],
    },
    {
      id: 'teep_hidden',
      group: 'Capacity & TEEP',
      name: 'TEEP & Hidden Factory',
      kpis: [
        { id: 'teep', label: 'TEEP', fmt: 'pct', higherIsBetter: true, badge: true, sum: (s) => s.teep, pt: (d) => d.teep, hr: null },
        { id: 'utilization', label: 'Utilization', fmt: 'pct', higherIsBetter: true, sum: (s) => s.utilization, pt: (d) => d.utilization, hr: null },
        { id: 'hiddenFactoryMinutes', label: 'Hidden Factory Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.hiddenFactoryMinutes, pt: (d) => d.hiddenFactoryMinutes, hr: null },
        { id: 'scheduleLostMinutes', label: 'Schedule Lost Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.scheduleLostMinutes, pt: (d) => d.scheduleLostMinutes, hr: null },
        { id: 'oeeLostMinutes', label: 'OEE Lost Time', fmt: 'hms', higherIsBetter: false, sum: (s) => s.oeeLostMinutes, pt: (d) => d.oeeLostMinutes, hr: (h) => h.downtimeMinutes },
        { id: 'oee', label: 'OEE', fmt: 'pct', higherIsBetter: true, sum: (s) => s.oee, pt: (d) => d.oee, hr: (h) => h.availability },
      ],
    },
  ];

  /* ── 1. Shop-Floor Andon Scoreboard (Screenshots 1 & 2) ───────────── */
  function renderAndonScoreboard(container, { asset, active, stats, entries, runs, now, isBranchAdmin, activitiesCatalog, timeFormat, clockText }) {
    if (!asset) {
      container.innerHTML = '<div class="andon-body" style="text-align:center"><span class="andon-big-label">No machine available for scoreboard display.</span></div>';
      return;
    }

    const activeCls = active ? classifyLocalEntry(active.type, active.inside) : { state: 'idle', label: 'Idle — Awaiting Run' };
    const isPending = active?.initialType === 'pending';
    const isDownAlert = active && activeCls.state === 'down';
    const activeElapsedMs = active ? Math.max(0, now - active.start) : 0;

    let bannerText = 'Idle — Ready to Start';
    if (active) {
      if (isPending) {
        bannerText = 'Timer Active — Select Reason on Stop';
      } else if (active.type === 'production') {
        bannerText = 'Running Normally';
      } else if (activeCls.state === 'down') {
        bannerText = `Down: ${activitiesCatalog[active.type]?.label ?? active.type}`;
      } else if (activeCls.state === 'changeover') {
        bannerText = `Changeover: ${activitiesCatalog[active.type]?.label ?? active.type}`;
      } else {
        bannerText = `Planned Stop: ${activitiesCatalog[active.type]?.label ?? active.type}`;
      }
    }

    const target = stats.plannedQuantity;
    const actual = stats.total;
    const efficiency = target > 0 && actual !== null ? actual / target : null;
    const remaining = target !== null && actual !== null ? Math.max(0, target - actual) : target;
    const effClass = efficiency === null ? '' : efficiency >= 0.95 ? 'good' : efficiency >= 0.78 ? 'warn' : 'low';
    const qualClass = stats.quality === null ? '' : stats.quality >= 0.98 ? 'good' : stats.quality >= 0.94 ? 'warn' : 'low';

    const activePart = (runs ?? [])
      .map((r) => [r.product, r.brand, r.packSize].filter(Boolean).join(' · '))
      .filter(Boolean)
      .join(' / ') || asset.name;

    // Build full-width shift timeline strip (Screenshot 1 & 2 style: colored segments + bright white remaining shift)
    let timelineHtml = '';
    const sortedEntries = [...(entries ?? [])].sort((a, b) => a.start - b.start);
    if (sortedEntries.length) {
      const startMs = sortedEntries[0].start;
      const plannedMs = Math.max((stats.plannedMinutes || 480) * 60_000, (Math.max(...sortedEntries.map((e) => e.end ?? now)) - startMs));
      let cursor = startMs;
      const segs = [];
      for (const e of sortedEntries) {
        if (e.start > cursor + 60_000) {
          const gapPct = ((e.start - cursor) / plannedMs) * 100;
          segs.push(`<div class="andon-tl-seg state-gap" style="width:${gapPct.toFixed(2)}%"></div>`);
        }
        const segEnd = e.end ?? now;
        const widthPct = Math.max(0.7, ((segEnd - e.start) / plannedMs) * 100);
        const cls = classifyLocalEntry(e.type, e.inside);
        segs.push(`<div class="andon-tl-seg state-${cls.state} ${e.end === null ? 'is-active' : ''}" style="width:${widthPct.toFixed(2)}%" title="${esc(activitiesCatalog[e.type]?.label ?? e.type)}"></div>`);
        cursor = Math.max(cursor, segEnd);
      }
      timelineHtml = segs.join('');
    } else if (active) {
      const widthPct = Math.min(100, Math.max(6, (activeElapsedMs / (480 * 60_000)) * 100));
      timelineHtml = `<div class="andon-tl-seg state-${activeCls.state} is-active" style="width:${widthPct.toFixed(2)}%"></div>`;
    }

    const plantClock = timeFormat.format(now);

    if (isDownAlert) {
      // Screenshot 2: High-Visibility Red Down Alert Mode!
      container.innerHTML = `
        <div class="andon-alert-hero">
          <div class="andon-alert-title">${esc(bannerText)}</div>
          <div class="andon-alert-clock" id="andon-live-clock">${clockText(activeElapsedMs)}</div>
          ${active.notes ? `<div class="andon-alert-sub">${esc(active.notes)}</div>` : ''}
        </div>
        <div class="andon-alert-kpis">
          <div>
            <span class="andon-mid-num">${num(target)}</span>
            <span class="andon-mid-label">Target</span>
          </div>
          <div>
            <span class="andon-mid-num">${num(actual)}</span>
            <span class="andon-mid-label">Actual</span>
          </div>
          <div>
            <span class="andon-mid-num ${isBranchAdmin ? qualClass : effClass}">${isBranchAdmin ? pct(stats.quality) : pct(efficiency)}</span>
            <span class="andon-mid-label">${isBranchAdmin ? 'Quality' : 'Progress'}</span>
          </div>
        </div>
        <div class="andon-timeline-wrap">
          <div class="andon-timeline-bar">${timelineHtml}</div>
        </div>
        <div class="andon-footer">
          <span>${esc(activePart)} <span style="opacity:0.72;font-size:0.8em">· ${esc(asset.code || asset.id)}</span></span>
          <span class="andon-footer-clock" id="andon-plant-clock">${esc(plantClock)}</span>
        </div>`;
      return;
    }

    // Screenshot 1: Running Normally / Changeover / Planned / Idle Scoreboard Mode!
    container.innerHTML = `
      <div class="andon-banner state-${activeCls.state}">
        <span>${esc(bannerText)}</span>
        <span class="andon-banner-clock" id="andon-live-clock">${active ? hmsShort(activeElapsedMs) : '0:00'}</span>
      </div>
      <div class="andon-body">
        <div class="andon-hero-counters">
          <div>
            <span class="andon-big-num">${num(target)}</span>
            <span class="andon-big-label">Target (${esc(asset.unit)})</span>
          </div>
          <div>
            <span class="andon-big-num">${num(actual)}</span>
            <span class="andon-big-label">Actual (${esc(asset.unit)})</span>
          </div>
        </div>
        <div class="andon-sub-kpis">
          <div>
            <span class="andon-mid-num ${effClass}">${pct(efficiency)}</span>
            <span class="andon-mid-label">Efficiency</span>
          </div>
          <div>
            <span class="andon-mid-num">${isBranchAdmin ? hmsText(stats.downtime) : num(remaining)}</span>
            <span class="andon-mid-label">${isBranchAdmin ? 'Total Down' : 'Remaining'}</span>
          </div>
          <div>
            <span class="andon-mid-num ${isBranchAdmin ? qualClass : effClass}">${isBranchAdmin ? pct(stats.quality) : pct(stats.oee ?? efficiency)}</span>
            <span class="andon-mid-label">${isBranchAdmin ? 'Quality' : 'Target Done'}</span>
          </div>
        </div>
      </div>
      <div class="andon-timeline-wrap">
        <div class="andon-timeline-bar">${timelineHtml}</div>
      </div>
      <div class="andon-footer">
        <span>${esc(activePart)} <span style="opacity:0.72;font-size:0.8em">· ${esc(asset.code || asset.id)}</span></span>
        <span class="andon-footer-clock" id="andon-plant-clock">${esc(plantClock)}</span>
      </div>`;
  }

  /* ── 2. Multi-Line Plant Timeline (Screenshot 3) ──────────────────── */
  function renderPlantTimeline({ container, inspectorEl, windowLabelEl, timeline, zoom, pan, scopeFilter, selectedSegId, onSelectSeg, onOpenAsset, timeFormat, shortDate, isRoot }) {
    if (!timeline || !timeline.rows?.length) {
      container.innerHTML = '<div class="empty"><strong>No machines in timeline</strong><p>Add equipment or log shift activity to view synchronized plant state timelines.</p></div>';
      if (windowLabelEl) windowLabelEl.textContent = '';
      if (inspectorEl) inspectorEl.hidden = true;
      return;
    }

    const filteredRows = timeline.rows.filter((row) => {
      if (!scopeFilter || scopeFilter === 'all') return true;
      return isRoot ? row.branchId === scopeFilter : row.group === scopeFilter;
    });

    if (!filteredRows.length) {
      container.innerHTML = '<div class="empty"><strong>No lines match this filter</strong><p>Choose All lines or a different group/branch.</p></div>';
      if (inspectorEl) inspectorEl.hidden = true;
      return;
    }

    const fullStart = timeline.windowStartMs;
    const fullEnd = Math.max(fullStart + 3_600_000, timeline.windowEndMs);
    const fullSpan = fullEnd - fullStart;
    const visibleSpan = fullSpan / Math.max(1, zoom);
    const maxOffset = Math.max(0, fullSpan - visibleSpan);
    const viewStart = fullStart + Math.max(0, Math.min(1, pan)) * maxOffset;
    const viewEnd = viewStart + visibleSpan;

    if (windowLabelEl) {
      windowLabelEl.textContent = `${timeFormat.format(viewStart)} – ${timeFormat.format(viewEnd)} (${zoom > 1 ? `${zoom}× zoom` : 'Full shift'})`;
    }

    const tickCount = 8;
    const ticks = [];
    for (let i = 0; i <= tickCount; i++) {
      const ts = viewStart + (i / tickCount) * visibleSpan;
      ticks.push({ pct: (i / tickCount) * 100, ts });
    }
    const gridlinesHtml = ticks.slice(1, -1).map((t) => `<span class="tl-gridline" style="left:${t.pct.toFixed(2)}%"></span>`).join('');

    let selectedSegmentObj = null;
    const segLookup = new Map();

    const rowsHtml = filteredRows.map((row) => {
      const segsHtml = row.segments.map((seg) => {
        const sStart = seg.start;
        const sEnd = seg.end ?? timeline.now;
        if (sEnd <= viewStart || sStart >= viewEnd) return '';
        const clampedStart = Math.max(viewStart, sStart);
        const clampedEnd = Math.min(viewEnd, sEnd);
        const leftPct = ((clampedStart - viewStart) / visibleSpan) * 100;
        const widthPct = Math.max(0.45, ((clampedEnd - clampedStart) / visibleSpan) * 100);
        const isSel = seg.id === selectedSegId;
        const payload = { ...seg, rowName: row.name, rowCode: row.code, rowBranch: row.branchName, rowGroup: row.group };
        segLookup.set(seg.id, payload);
        if (isSel) selectedSegmentObj = payload;
        const tip = `${row.name} · ${seg.label} (${hmsText(seg.durationMs / 60_000)})${seg.notes ? ` — ${seg.notes}` : ''}`;
        const noteBadge = seg.hasNote && widthPct >= 2.2 ? '<span class="tl-note-badge" title="Has shift note">1</span>' : '';
        return `<button type="button" class="tl-seg state-${seg.state} ${seg.active ? 'is-active' : ''} ${isSel ? 'is-selected' : ''}" data-tl-seg="${esc(seg.id)}" style="left:${leftPct.toFixed(3)}%;width:${widthPct.toFixed(3)}%" title="${esc(tip)}" aria-label="${esc(tip)}">${noteBadge}</button>`;
      }).join('');

      const subText = isRoot ? `${row.branchName} · ${row.group}` : `${row.code} · ${row.group}`;
      return `<div class="tl-row">
        <button type="button" class="tl-label" data-tl-open="${esc(row.assetId)}" data-tl-branch="${esc(row.branchId)}">
          <span class="tl-label-name">${esc(row.name)}</span>
          <span class="tl-label-sub"><span class="state-dot state-${row.currentState}"></span>${esc(subText)}</span>
        </button>
        <div class="tl-track">
          ${gridlinesHtml}
          ${segsHtml}
        </div>
      </div>`;
    }).join('');

    const axisHtml = `
      <div class="tl-axis-row">
        <div></div>
        <div class="tl-axis">
          ${ticks.map((t) => `<span class="tl-tick" style="left:${t.pct.toFixed(2)}%">${esc(timeFormat.format(t.ts).replace(/:\d\d(?=\s|$)/, ''))}<br>${esc(shortDate(timeline.date))}</span>`).join('')}
        </div>
      </div>`;

    container.innerHTML = `<div class="tl-grid-wrap">${rowsHtml}${axisHtml}</div>`;

    container.querySelectorAll('[data-tl-seg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onSelectSeg) onSelectSeg(btn.dataset.tlSeg);
      });
    });
    container.querySelectorAll('[data-tl-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onOpenAsset) onOpenAsset(btn.dataset.tlOpen, btn.dataset.tlBranch);
      });
    });

    if (inspectorEl) {
      if (!selectedSegmentObj) {
        inspectorEl.hidden = true;
      } else {
        const s = selectedSegmentObj;
        const clsText = s.type === 'production' ? 'Production run' : s.inside ? 'Planned downtime' : 'Unplanned downtime';
        inspectorEl.hidden = false;
        inspectorEl.innerHTML = `
          <div>
            <strong><span class="state-dot state-${s.state}" style="margin-right:6px"></span>${esc(s.rowName)} (${esc(s.rowCode)}) — ${esc(s.label)}</strong>
            <div class="tl-insp-meta">
              <span>Window: <strong class="mono">${esc(timeFormat.format(s.start))} – ${s.active ? 'In progress' : esc(timeFormat.format(s.end))}</strong></span>
              <span>Duration: <strong class="mono">${hmsText(s.durationMs / 60_000)}</strong></span>
              <span>Classification: <strong>${esc(clsText)}</strong></span>
              ${s.startedBy ? `<span>Started by: <strong>${esc(s.startedBy)}</strong></span>` : ''}
              ${s.stoppedBy ? `<span>Stopped by: <strong>${esc(s.stoppedBy)}</strong></span>` : ''}
            </div>
            ${s.notes ? `<div class="tl-insp-meta" style="margin-top:6px"><span>Shift Note: <strong>${esc(s.notes)}</strong></span></div>` : ''}
          </div>
          <button type="button" class="button sm ghost" id="tl-insp-close">Close</button>`;
        inspectorEl.querySelector('#tl-insp-close')?.addEventListener('click', () => {
          if (onSelectSeg) onSelectSeg(null);
        });
      }
    }
  }

  /* ── 3. Hierarchical All Production Tree Table (Screenshot 4) ─────── */
  function renderHierarchyTree({ tbody, rootNode, collapsedSet, onToggle, onOpenNode }) {
    if (!rootNode) {
      tbody.innerHTML = '<tr><td colspan="10">No production equipment configured yet.</td></tr>';
      return;
    }

    const rows = [];
    function walk(node, level) {
      const hasChildren = Array.isArray(node.children) && node.children.length > 0;
      const isCollapsed = collapsedSet.has(node.id);
      const indent = level * 20;
      const toggleBtn = hasChildren
        ? `<button type="button" class="tree-toggle" data-tree-toggle="${esc(node.id)}" aria-expanded="${!isCollapsed}" aria-label="${isCollapsed ? 'Expand' : 'Collapse'} ${esc(node.name)}">${isCollapsed ? '&#9656;' : '&#9662;'}</button>`
        : '<span class="tree-spacer"></span>';
      const iconLabel = node.type === 'enterprise' ? '&#9678;' : node.type === 'branch' ? '&#9635;' : node.type === 'group' ? '&#9643;' : '&#9881;';
      const nameHtml = node.type === 'machine' || node.type === 'branch'
        ? `<button type="button" class="link-button" data-tree-open="${esc(node.id)}" data-tree-type="${esc(node.type)}" data-tree-branch="${esc(node.branchId || node.id)}">${esc(node.name)}</button>`
        : `<span>${esc(node.name)}</span>`;

      const stateCell = node.liveState === 'multiple'
        ? `<span class="tree-state-cell">${esc(node.liveStateLabel)}</span>`
        : `<span class="tree-state-cell"><span class="state-dot state-${node.liveState}"></span>${esc(node.liveStateLabel)}</span>`;

      rows.push(`<tr class="tree-row level-${level}">
        <td>
          <span class="tree-cell" style="padding-left:${indent}px">
            ${toggleBtn}
            <span style="opacity:0.65;font-size:12px" aria-hidden="true">${iconLabel}</span>
            ${nameHtml}
          </span>
        </td>
        <td>${stateCell}</td>
        <td>${esc(node.liveReason || 'Idle')}</td>
        <td>${esc(node.activePart || BLANK)}</td>
        <td class="num">${pct(node.oee)}${pillBar(node.oee)}</td>
        <td class="num">${num(node.inCount)}</td>
        <td class="num">${num(node.goodCount)}</td>
        <td class="num">${hmsText(node.runMinutes)}</td>
        <td class="num">${hmsText(node.downMinutes)}</td>
        <td class="num">${hmsText(node.plannedStopMinutes)}</td>
      </tr>`);

      if (hasChildren && !isCollapsed) {
        for (const child of node.children) walk(child, level + 1);
      }
    }

    walk(rootNode, 0);
    tbody.innerHTML = rows.join('');

    tbody.querySelectorAll('[data-tree-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onToggle) onToggle(btn.dataset.treeToggle);
      });
    });
    tbody.querySelectorAll('[data-tree-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onOpenNode) onOpenNode(btn.dataset.treeOpen, btn.dataset.treeType, btn.dataset.treeBranch);
      });
    });
  }

  /* ── 4. Vorne 8-Card KPI Dashboard Grid (Screenshots 5 & 6) ───────── */
  function renderKpiDashboardGrid(container, summary, scopeLabel, fleet) {
    if (!summary) {
      container.innerHTML = '<div class="panel empty" style="grid-column:1/-1"><strong>Loading KPI dashboards…</strong></div>';
      return;
    }
    const s = summary;
    const sbl = s.sixBigLosses ?? {};

    const card = (title, sections) => `
      <article class="kpi-group-card">
        <header class="kpi-group-head">
          <h3>${esc(title)}</h3>
          <span class="kpi-group-scope">${esc(scopeLabel)}</span>
        </header>
        <div class="kpi-group-body">
          ${sections.map((sec) => `
            <div class="kpi-group-sec">${esc(sec.heading)}</div>
            ${sec.rows.map((r) => `
              <div class="kpi-group-row">
                <span class="kpi-group-row-label">${esc(r.label)}</span>
                <span class="kpi-group-row-val">${esc(r.val)}${r.pill ?? ''}</span>
              </div>`).join('')}
          `).join('')}
        </div>
      </article>`;

    container.innerHTML = [
      card('Counts and Speed', [
        {
          heading: 'Core Counters',
          rows: [
            { label: 'In Count', val: num(s.inCount) },
            { label: 'Good Count', val: num(s.goodCount) },
            { label: 'Reject Count', val: num(s.rejectCount) },
          ],
        },
        {
          heading: 'Additional Counters',
          rows: [
            { label: 'Percent Good', val: pct(s.percentGood), pill: pillBar(s.percentGood, { goodMin: 0.98, warnMin: 0.94 }) },
            { label: 'Percent Reject', val: pct(s.percentReject), pill: pillBar(s.percentReject, { goodMin: 0.02, warnMin: 0.05, invert: true }) },
          ],
        },
        {
          heading: 'Speed',
          rows: [
            { label: 'In Speed PPH', val: pph(s.inSpeedPph) },
            { label: 'Good Speed PPH', val: pph(s.goodSpeedPph) },
            { label: 'Reject Speed PPH', val: pph(s.rejectSpeedPph) },
          ],
        },
      ]),
      card('Cycles', [
        {
          heading: 'Cycle Efficiency',
          rows: [
            { label: 'Total Ideal Time', val: hmsText(s.idealTimeMinutes) },
            { label: 'Small Stops (<5m)', val: num(s.smallStopCount) },
            { label: 'Unplanned Stops', val: num(s.unplannedStopCount) },
          ],
        },
        {
          heading: 'Cycle Loss',
          rows: [
            { label: 'Run Cycle Variance', val: hmsText(s.runCycleLostMinutes) },
            { label: 'Cycle Lost Time', val: hmsText(s.cycleLostMinutes) },
            { label: 'Small Stop Lost Time', val: hmsText(s.smallStopMinutes) },
          ],
        },
        {
          heading: 'Cycle Times',
          rows: [
            { label: 'Ideal Cycle Time', val: cycleSecText(s.idealCycleSeconds) },
            { label: 'Avg. Cycle Time', val: cycleSecText(s.avgCycleSeconds) },
          ],
        },
      ]),
      card('Production Time', [
        {
          heading: 'Impact Times',
          rows: [
            { label: 'Run Time', val: hmsText(s.runMinutes) },
            { label: 'Down Time', val: hmsText(s.downMinutes) },
            { label: 'Planned Stop Time', val: hmsText(s.plannedStopMinutes) },
            { label: 'Not Scheduled Time', val: hmsText(s.notScheduledMinutes) },
          ],
        },
        {
          heading: 'Impact Percentages',
          rows: [
            { label: 'Percent Run', val: pct(s.percentRun), pill: pillBar(s.percentRun, { goodMin: 0.85, warnMin: 0.7 }) },
            { label: 'Percent Down', val: pct(s.percentDown), pill: pillBar(s.percentDown, { goodMin: 0.05, warnMin: 0.12, invert: true }) },
            { label: 'Percent Planned Stop', val: pct(s.percentPlannedStop), pill: pillBar(s.percentPlannedStop, { goodMin: 0.08, warnMin: 0.15, invert: true }) },
          ],
        },
        {
          heading: 'Additional Times & Reliability',
          rows: [
            { label: 'Manufacturing Time', val: hmsText(s.manufacturingMinutes) },
            { label: 'Production Time', val: hmsText(s.plannedMinutes) },
            { label: 'MTBF', val: hmsText(s.mtbfMinutes) },
            { label: 'MTTR', val: hmsText(s.mttrMinutes) },
          ],
        },
      ]),
      card('Targets', [
        {
          heading: 'Efficiency and Variance',
          rows: [
            { label: 'Efficiency', val: pct(s.efficiency), pill: pillBar(s.efficiency, { goodMin: 0.95, warnMin: 0.8 }) },
            { label: 'Percent Variance', val: s.percentVariance === null ? BLANK : `${s.percentVariance >= 0 ? '+' : ''}${pct(s.percentVariance)}` },
            { label: 'Count Variance', val: s.countVariance === null ? BLANK : `${s.countVariance >= 0 ? '+' : ''}${num(s.countVariance)}` },
          ],
        },
        {
          heading: 'Planning',
          rows: [
            { label: 'Goal Count', val: num(s.goalCount) },
            { label: 'Actual Count', val: num(s.actualCount) },
            { label: 'Good Count Left', val: num(s.goodCountLeft) },
            { label: 'Percent Done', val: pct(s.percentDone), pill: pillBar(s.percentDone, { goodMin: 0.9, warnMin: 0.7 }) },
          ],
        },
      ]),
      card('OEE', [
        {
          heading: 'Core OEE',
          rows: [
            { label: 'Availability', val: pct(s.availability), pill: pillBar(s.availability) },
            { label: 'Performance', val: pct(s.performance), pill: pillBar(s.performance) },
            { label: 'Quality', val: pct(s.quality), pill: pillBar(s.quality, { goodMin: 0.98, warnMin: 0.94 }) },
            { label: 'OEE', val: pct(s.oee), pill: pillBar(s.oee) },
          ],
        },
        {
          heading: 'OEE Loss Percentages',
          rows: [
            { label: 'Availability Loss', val: pct(s.availabilityLoss), pill: pillBar(s.availabilityLoss, { goodMin: 0.1, warnMin: 0.2, invert: true }) },
            { label: 'Performance Loss', val: pct(s.performanceLoss), pill: pillBar(s.performanceLoss, { goodMin: 0.1, warnMin: 0.2, invert: true }) },
            { label: 'Quality Loss', val: pct(s.qualityLoss), pill: pillBar(s.qualityLoss, { goodMin: 0.02, warnMin: 0.05, invert: true }) },
          ],
        },
      ]),
      card('Six Big Losses', [
        {
          heading: 'Six Big Losses Percentages',
          rows: [
            { label: 'Breakdown Loss', val: pct(sbl.breakdownPct), pill: pillBar(sbl.breakdownPct, { goodMin: 0.04, warnMin: 0.1, invert: true }) },
            { label: 'Changeover / Setup Loss', val: pct(sbl.changeoverPct), pill: pillBar(sbl.changeoverPct, { goodMin: 0.05, warnMin: 0.12, invert: true }) },
            { label: 'Planned Stop Loss', val: pct(sbl.plannedStopPct), pill: pillBar(sbl.plannedStopPct, { goodMin: 0.05, warnMin: 0.12, invert: true }) },
            { label: 'Small Stop Loss', val: pct(sbl.smallStopPct), pill: pillBar(sbl.smallStopPct, { goodMin: 0.02, warnMin: 0.06, invert: true }) },
            { label: 'Speed / Cycle Loss', val: pct(sbl.speedLossPct), pill: pillBar(sbl.speedLossPct, { goodMin: 0.05, warnMin: 0.12, invert: true }) },
            { label: 'Reject Loss', val: pct(sbl.rejectLossPct), pill: pillBar(sbl.rejectLossPct, { goodMin: 0.02, warnMin: 0.05, invert: true }) },
          ],
        },
        {
          heading: 'Six Big Losses Times',
          rows: [
            { label: 'Breakdown Time', val: hmsText(sbl.breakdownMinutes) },
            { label: 'Changeover Time', val: hmsText(sbl.changeoverMinutes) },
            { label: 'Speed Lost Time', val: hmsText(sbl.speedLossMinutes) },
            { label: 'Reject Lost Time', val: hmsText(sbl.rejectLossMinutes) },
          ],
        },
      ]),
      card('TEEP', [
        {
          heading: 'Core TEEP',
          rows: [
            { label: 'TEEP', val: pct(s.teep), pill: pillBar(s.teep, { goodMin: 0.6, warnMin: 0.35 }) },
            { label: 'Utilization', val: pct(s.utilization), pill: pillBar(s.utilization, { goodMin: 0.7, warnMin: 0.4 }) },
            { label: 'Schedule Loss', val: pct(s.scheduleLossPct), pill: pillBar(s.scheduleLossPct, { goodMin: 0.25, warnMin: 0.55, invert: true }) },
            { label: 'Production Loss', val: pct(s.productionLossPct), pill: pillBar(s.productionLossPct, { goodMin: 0.1, warnMin: 0.2, invert: true }) },
          ],
        },
        {
          heading: 'TEEP Lost Time',
          rows: [
            { label: 'Schedule Lost Time', val: hmsText(s.scheduleLostMinutes) },
            { label: 'OEE Lost Time', val: hmsText(s.oeeLostMinutes) },
            { label: 'Hidden Factory Time', val: hmsText(s.hiddenFactoryMinutes) },
            { label: 'Fully Productive Time', val: hmsText(s.fullyProductiveMinutes) },
          ],
        },
      ]),
      card('Fleet & Shift Activity', [
        {
          heading: 'Live Status',
          rows: [
            { label: 'Total Machines', val: num(fleet?.totalMachines ?? 0) },
            { label: 'Running Now', val: num(fleet?.running ?? 0) },
            { label: 'In Stop / Changeover', val: num(fleet?.downtimeActivity ?? 0) },
            { label: 'Idle Now', val: num(fleet?.idle ?? 0) },
          ],
        },
        {
          heading: 'Period Summary',
          rows: [
            { label: 'Machine-Days Analyzed', val: num(s.machineDays) },
            { label: 'Complete OEE Machine-Days', val: num(s.withOee) },
            { label: 'Total Activity Logs', val: num(s.totalEntries) },
            { label: 'Total Stop Events', val: num(s.totalStopCount) },
          ],
        },
      ]),
    ].join('');
  }

  /* ── 5. Single-KPI Trend Chart with Linear Regression (Screenshots 10 & 13) */
  function renderSingleKpiChart({ container, legendEl, points, label, fmt, style = 'line', onPickDate }) {
    const valid = points.filter((p) => p.value !== null && p.value !== undefined && Number.isFinite(p.value));
    if (!points.length || !valid.length) {
      container.innerHTML = '<div class="empty"><strong>No trend data available for this metric in the selected window</strong><p>Choose Daily (D) granularity or log production and shift data for this period.</p></div>';
      if (legendEl) legendEl.innerHTML = '';
      return;
    }

    const W = 820;
    const H = 280;
    const padL = 62;
    const padR = 20;
    const padT = 20;
    const padB = 36;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const vals = valid.map((p) => p.value);
    let minY = Math.min(0, ...vals);
    let maxY = Math.max(...vals);
    if (fmt === 'pct') {
      minY = Math.min(0, minY);
      maxY = Math.max(1, Math.ceil(maxY * 10) / 10);
    } else if (maxY <= minY) {
      maxY = minY + 1;
    } else {
      maxY = maxY * 1.12;
    }

    const xPos = (i) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const yPos = (v) => padT + innerH - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * innerH;

    const yTickCount = 5;
    const gridParts = [];
    for (let t = 0; t <= yTickCount; t++) {
      const val = minY + (t / yTickCount) * (maxY - minY);
      const y = yPos(val).toFixed(1);
      const tickLabel = fmt === 'pct'
        ? `${Math.round(val * 100)}%`
        : fmt === 'hms'
          ? hmsText(val)
          : num(val);
      gridParts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
        <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${esc(tickLabel)}</text>`);
    }

    const labelStep = points.length > 14 ? 3 : points.length > 9 ? 2 : 1;
    const xLabels = points.map((p, i) => {
      if (i % labelStep !== 0 && i !== points.length - 1) return '';
      return `<text x="${xPos(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${esc(p.label)}</text>`;
    }).join('');

    const seriesSvg = [];
    if (style === 'bar') {
      const barW = Math.max(8, Math.min(44, (innerW / Math.max(1, points.length)) * 0.62));
      points.forEach((p, i) => {
        if (p.value === null || p.value === undefined || !Number.isFinite(p.value)) return;
        const cx = xPos(i);
        const yZero = yPos(0);
        const yVal = yPos(p.value);
        const top = Math.min(yZero, yVal);
        const h = Math.max(2, Math.abs(yZero - yVal));
        seriesSvg.push(`<rect x="${(cx - barW / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="var(--pareto-blue)" fill-opacity="0.88"/>`);
      });
    } else {
      const segs = [];
      let cur = [];
      points.forEach((p, i) => {
        if (p.value !== null && p.value !== undefined && Number.isFinite(p.value)) cur.push({ x: xPos(i), y: yPos(p.value), p });
        else if (cur.length) { segs.push(cur); cur = []; }
      });
      if (cur.length) segs.push(cur);
      for (const seg of segs) {
        if (seg.length > 1) {
          const d = seg.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
          seriesSvg.push(`<path d="${d}" fill="none" stroke="var(--pareto-blue)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`);
        }
        for (const pt of seg) {
          seriesSvg.push(`<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="3.8" fill="var(--pareto-blue)" stroke="var(--surface)" stroke-width="1.6"/>`);
        }
      }
    }

    // Linear regression trendline overlay (Vorne XL style!)
    const reg = linearRegression(points.map((p) => p.value));
    let trendSvg = '';
    if (reg && points.length > 1) {
      const y1 = yPos(reg.at(0));
      const y2 = yPos(reg.at(points.length - 1));
      trendSvg = `<line x1="${xPos(0).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${xPos(points.length - 1).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--spark-stroke)" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 4"/>`;
    }

    const colW = points.length > 1 ? innerW / (points.length - 1) : innerW;
    const hitZones = points.map((p, i) => {
      const cx = xPos(i);
      const x = Math.max(padL, cx - colW / 2);
      const w = Math.min(W - padR - x, colW);
      return `<rect class="chart-hit" data-idx="${i}" x="${x.toFixed(1)}" y="${padT}" width="${Math.max(8, w).toFixed(1)}" height="${innerH}" fill="transparent" style="cursor:pointer"/>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} trend chart">
        ${gridParts.join('')}
        ${trendSvg}
        ${seriesSvg.join('')}
        ${xLabels}
        ${hitZones}
      </svg>
      <div class="chart-tooltip" hidden></div>`;

    const tooltip = container.querySelector('.chart-tooltip');
    container.querySelectorAll('.chart-hit').forEach((rect) => {
      const idx = Number(rect.dataset.idx);
      const p = points[idx];
      rect.addEventListener('mouseenter', () => {
        tooltip.innerHTML = `<strong>${esc(p.fullLabel || p.label)}</strong><div>${esc(label)}: <strong class="mono">${esc(formatMetricValue(p.value, fmt))}</strong></div>`;
        tooltip.hidden = false;
        const svgRect = container.querySelector('svg').getBoundingClientRect();
        const px = (xPos(idx) / W) * svgRect.width;
        const tipW = tooltip.offsetWidth || 160;
        const left = Math.max(8, Math.min(svgRect.width - tipW - 8, idx >= points.length / 2 ? px - tipW - 14 : px + 14));
        tooltip.style.left = `${left}px`;
        tooltip.style.bottom = '42px';
      });
      rect.addEventListener('mouseleave', () => { tooltip.hidden = true; });
      rect.addEventListener('click', () => {
        if (onPickDate && p.date) onPickDate(p.date);
      });
    });

    if (legendEl) {
      legendEl.innerHTML = `
        <span><span class="chart-legend-dot" style="background:var(--pareto-blue);height:4px"></span>${esc(label)}</span>
        ${reg ? `<span><span class="chart-legend-dot" style="background:var(--spark-stroke);opacity:0.6"></span>${esc(label)} Trend</span>` : ''}`;
    }
  }

  /* ── 6. Advanced Analytics View (Screenshots 10 & 11) ─────────────── */
  function renderAdvancedAnalytics({
    data, viewId, selectedKpiId, granularity, chartStyle, searchQuery,
    viewLabelEl, viewListEl, kpiBarEl, chartTitleEl, chartBoxEl, chartLegendEl, compareNoteEl,
    onPickView, onPickKpi, onPickDate, shortDate, displayDate,
  }) {
    const activeView = BUILT_IN_VIEWS.find((v) => v.id === viewId) ?? BUILT_IN_VIEWS[0];
    if (viewLabelEl) viewLabelEl.textContent = activeView.name;

    // Populate Built-In Views searchable dropdown
    if (viewListEl) {
      const q = (searchQuery || '').trim().toLowerCase();
      const filtered = BUILT_IN_VIEWS.filter((v) => !q || v.name.toLowerCase().includes(q) || v.group.toLowerCase().includes(q));
      const groups = new Map();
      for (const v of filtered) {
        if (!groups.has(v.group)) groups.set(v.group, []);
        groups.get(v.group).push(v);
      }
      viewListEl.innerHTML = [...groups.entries()].map(([grp, items]) => `
        <div class="view-picker-group">${esc(grp)}</div>
        ${items.map((v) => `<button type="button" class="view-picker-item" role="option" aria-selected="${v.id === activeView.id}" data-adv-view="${esc(v.id)}">${esc(v.name)}</button>`).join('')}
      `).join('') || '<div class="combo-empty">No built-in views match your search.</div>';
      viewListEl.querySelectorAll('[data-adv-view]').forEach((btn) => {
        btn.addEventListener('click', () => { if (onPickView) onPickView(btn.dataset.advView); });
      });
    }

    if (!data?.summary) {
      kpiBarEl.innerHTML = '<div class="empty" style="grid-column:1/-1"><strong>Loading analytics…</strong></div>';
      return;
    }

    if (compareNoteEl) {
      compareNoteEl.textContent = `Period ${displayDate(data.startDate)} – ${displayDate(data.endDate)} · Trends vs ${displayDate(data.prevStartDate)} – ${displayDate(data.prevEndDate)}`;
    }

    const activeKpi = activeView.kpis.find((k) => k.id === selectedKpiId) ?? activeView.kpis[0];

    kpiBarEl.innerHTML = activeView.kpis.map((kpi) => {
      const curVal = kpi.sum(data.summary);
      const prevVal = kpi.sum(data.previousSummary ?? {});
      const trend = computeTrendDelta(curVal, prevVal, kpi.higherIsBetter);
      const sparkVals = kpi.pt ? (data.series ?? []).map((d) => kpi.pt(d)) : [];
      let badgeCls = '';
      if (kpi.badge && curVal !== null && Number.isFinite(curVal)) {
        const t = tierFor(curVal, { goodMin: 0.85, warnMin: 0.65 });
        badgeCls = t === 'tier-good' ? 'badge-good' : t === 'tier-warn' ? 'badge-warn' : 'badge-low';
      }
      return `<button type="button" class="spark-kpi-card" data-adv-kpi="${esc(kpi.id)}" aria-pressed="${kpi.id === activeKpi.id}">
        <span class="spark-kpi-title">${esc(kpi.label)}</span>
        <div class="spark-kpi-body">
          <span class="spark-kpi-val ${badgeCls}">${esc(formatMetricValue(curVal, kpi.fmt))}</span>
          <div class="spark-right">
            <span class="spark-trend">${esc(trend.text)}<span class="trend-dot ${trend.dir}"></span></span>
            ${sparklineSvg(sparkVals)}
          </div>
        </div>
      </button>`;
    }).join('');

    kpiBarEl.querySelectorAll('[data-adv-kpi]').forEach((btn) => {
      btn.addEventListener('click', () => { if (onPickKpi) onPickKpi(btn.dataset.advKpi); });
    });

    // Build series points based on granularity (H / D / W)
    let chartPoints = [];
    let titleSuffix = '';
    if (granularity === 'H' && activeKpi.hr && data.hourlySeries?.length) {
      const nonEmpty = data.hourlySeries.filter((h) => h.loggedMinutes > 0);
      const rows = nonEmpty.length ? nonEmpty : data.hourlySeries.slice(7, 17);
      chartPoints = rows.map((h) => ({
        label: h.label,
        fullLabel: `${displayDate(data.endDate)} · ${h.label}`,
        value: activeKpi.hr(h),
      }));
      titleSuffix = ` (Hourly · ${shortDate(data.endDate)})`;
    } else if (granularity === 'W' && activeKpi.pt && data.series?.length > 7) {
      // Group into 7-day weekly buckets
      for (let i = 0; i < data.series.length; i += 7) {
        const chunk = data.series.slice(i, i + 7);
        const vals = chunk.map((d) => activeKpi.pt(d)).filter((v) => v !== null && v !== undefined && Number.isFinite(v));
        const aggVal = !vals.length
          ? null
          : (activeKpi.fmt === 'pct' || activeKpi.fmt === 'pph' || activeKpi.fmt === 'sec')
            ? vals.reduce((a, b) => a + b, 0) / vals.length
            : vals.reduce((a, b) => a + b, 0);
        chartPoints.push({
          label: `${shortDate(chunk[0].date)}`,
          fullLabel: `${displayDate(chunk[0].date)} – ${displayDate(chunk[chunk.length - 1].date)}`,
          date: chunk[chunk.length - 1].date,
          value: aggVal,
        });
      }
      titleSuffix = ' (Weekly)';
    } else if (activeKpi.pt) {
      chartPoints = (data.series ?? []).map((d) => ({
        label: shortDate(d.date),
        fullLabel: displayDate(d.date),
        date: d.date,
        value: activeKpi.pt(d),
      }));
    }

    if (chartTitleEl) chartTitleEl.textContent = `${activeKpi.label}${titleSuffix}`;
    renderSingleKpiChart({
      container: chartBoxEl,
      legendEl: chartLegendEl,
      points: chartPoints,
      label: activeKpi.label,
      fmt: activeKpi.fmt,
      style: chartStyle,
      onPickDate,
    });
  }

  /* ── 7. Classic Dual-Axis Downtime Pareto Chart (Screenshot 12) ───── */
  function renderDualAxisPareto(container, rawItems, phaseFilter = 'all') {
    const filtered = (rawItems ?? []).filter((item) => {
      if (!phaseFilter || phaseFilter === 'all') return true;
      return item.phase === phaseFilter;
    });
    if (!filtered.length) {
      container.innerHTML = '<div class="empty"><strong>Zero downtime recorded in this filter</strong><p>No stop events match the selected time range and phase filter.</p></div>';
      return;
    }

    const sorted = [...filtered].sort((a, b) => b.minutes - a.minutes).slice(0, 10);
    const totalMin = sorted.reduce((sum, i) => sum + i.minutes, 0);
    let running = 0;
    const items = sorted.map((item) => {
      running += item.minutes;
      return {
        ...item,
        share: totalMin > 0 ? item.minutes / totalMin : 0,
        cumulativePct: totalMin > 0 ? running / totalMin : 0,
      };
    });

    const W = 860;
    const H = 300;
    const padL = 68;
    const padR = 54;
    const padT = 22;
    const padB = 54;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxMin = Math.max(...items.map((i) => i.minutes), 1) * 1.12;

    const slotW = innerW / items.length;
    const barW = Math.min(58, Math.max(18, slotW * 0.52));
    const cx = (i) => padL + slotW * (i + 0.5);
    const yLeft = (m) => padT + innerH - (m / maxMin) * innerH;
    const yRight = (p) => padT + innerH - Math.max(0, Math.min(1, p)) * innerH;

    // Horizontal grid + Left H:MM:SS ticks + Right % ticks
    const gridParts = [];
    for (let t = 0; t <= 4; t++) {
      const frac = t / 4;
      const y = (padT + innerH * (1 - frac)).toFixed(1);
      gridParts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
        <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${esc(hmsText(maxMin * frac))}</text>
        <text x="${W - padR + 8}" y="${Number(y) + 4}" text-anchor="start" font-size="10.5" fill="var(--chart-axis)" font-family="var(--font-mono)">${Math.round(frac * 100)}%</text>`);
    }

    const barsSvg = items.map((item, i) => {
      const x = cx(i) - barW / 2;
      const y = yLeft(item.minutes);
      const h = Math.max(2, padT + innerH - y);
      const shortLbl = item.shortLabel.length > 15 ? `${item.shortLabel.slice(0, 14)}…` : item.shortLabel;
      return `
        <rect class="pareto-bar" data-pidx="${i}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" fill="var(--pareto-blue)" style="cursor:pointer"/>
        <text x="${cx(i).toFixed(1)}" y="${H - 28}" text-anchor="middle" font-size="11" fill="var(--ink-2)" font-weight="600">${esc(shortLbl)}</text>
        <text x="${cx(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10" fill="var(--muted)" font-family="var(--font-mono)">${item.count} ${item.count === 1 ? 'stop' : 'stops'}</text>`;
    }).join('');

    const lineD = items.map((item, i) => `${i === 0 ? 'M' : 'L'}${cx(i).toFixed(1)},${yRight(item.cumulativePct).toFixed(1)}`).join(' ');
    const dotsSvg = items.map((item, i) => `<circle cx="${cx(i).toFixed(1)}" cy="${yRight(item.cumulativePct).toFixed(1)}" r="4" fill="var(--ink)" stroke="var(--surface)" stroke-width="1.5"/>`).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Downtime Pareto dual-axis chart">
        ${gridParts.join('')}
        ${barsSvg}
        <path d="${lineD}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>
        ${dotsSvg}
      </svg>
      <div class="chart-tooltip" hidden></div>`;

    const tooltip = container.querySelector('.chart-tooltip');
    container.querySelectorAll('.pareto-bar').forEach((bar) => {
      const idx = Number(bar.dataset.pidx);
      const item = items[idx];
      bar.addEventListener('mouseenter', () => {
        tooltip.innerHTML = `
          <strong>${esc(item.label)}</strong>
          <div>Duration: <strong class="mono">${hmsText(item.minutes)}</strong> (${item.count} ${item.count === 1 ? 'event' : 'events'})</div>
          <div>Share of Downtime: <strong class="mono">${pct(item.share)}</strong></div>
          <div>Cumulative Percent: <strong class="mono">${pct(item.cumulativePct)}</strong></div>
          <div>Unplanned: <strong class="mono">${hmsText(item.unplannedMinutes)}</strong> · Planned: <strong class="mono">${hmsText(item.plannedMinutes)}</strong></div>`;
        tooltip.hidden = false;
        const svgRect = container.querySelector('svg').getBoundingClientRect();
        const px = (cx(idx) / W) * svgRect.width;
        const tipW = tooltip.offsetWidth || 200;
        const left = Math.max(8, Math.min(svgRect.width - tipW - 8, idx >= items.length / 2 ? px - tipW - 14 : px + 14));
        tooltip.style.left = `${left}px`;
        tooltip.style.bottom = '62px';
      });
      bar.addEventListener('mouseleave', () => { tooltip.hidden = true; });
    });
  }

  /* ── 8. Ranked Top Losses & Changeover Table (Screenshot 14) ──────── */
  function renderTopLossesTable({ tbody, items, phaseFilter = 'all', onOpenAsset, isRoot }) {
    const filtered = (items ?? []).filter((item) => {
      if (!phaseFilter || phaseFilter === 'all') return true;
      return item.phase === phaseFilter;
    });
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8">No loss events recorded for this filter and time range.</td></tr>';
      return;
    }

    const totalPhaseMin = filtered.reduce((sum, i) => sum + i.minutes, 0);
    const maxCur = Math.max(...filtered.map((i) => i.minutes), 0.1);
    const maxPrev = Math.max(...filtered.map((i) => i.prevMinutes ?? 0), maxCur, 0.1);

    const phaseLabelMap = { changeover: 'Changeover', unplanned: 'Unplanned', planned: 'Planned' };

    const barHtml = (minutes, maxVal) => {
      if (!minutes || minutes <= 0) return '<span class="info-muted mono">0m 00s</span>';
      const pctW = Math.max(4, Math.min(100, (minutes / maxVal) * 100));
      const text = hmsCompact(minutes);
      if (pctW >= 42) {
        return `<div class="loss-bar-wrap"><span class="loss-bar-fill" style="width:${pctW.toFixed(1)}%">${esc(text)}</span></div>`;
      }
      return `<div class="loss-bar-wrap"><span class="loss-bar-fill" style="width:${pctW.toFixed(1)}%"></span><span class="loss-bar-outside">${esc(text)}</span></div>`;
    };

    tbody.innerHTML = filtered.slice(0, 20).map((item, idx) => {
      const share = totalPhaseMin > 0 ? item.minutes / totalPhaseMin : 0;
      const trend = item.trendPct;
      let trendHtml = '<span class="info-muted">—</span>';
      if (trend !== null && trend !== undefined && Number.isFinite(trend)) {
        const dir = Math.abs(trend) < 0.005 ? 'neutral' : trend < 0 ? 'good' : 'bad';
        const sign = trend > 0 ? '+' : '';
        trendHtml = `<span class="trend-cell">${sign}${(trend * 100).toFixed(1)}%<span class="trend-dot ${dir}"></span></span>`;
      }
      return `<tr>
        <td class="num">${idx + 1}</td>
        <td>
          <button type="button" class="link-button" data-loss-open="${esc(item.assetId)}" data-loss-branch="${esc(item.branchId)}">${esc(item.assetName)}</button>
          <span class="row-note">${esc(item.assetCode)}${isRoot ? ` · ${esc(item.branchName)}` : ` · ${esc(item.group)}`}</span>
        </td>
        <td>
          <span class="loss-phase-tag">${esc(phaseLabelMap[item.phase] || 'Loss')}</span>
          <span class="loss-reason-crimson">${esc(item.label)}</span>
          ${item.sampleNote ? `<span class="row-note">${esc(item.sampleNote)}</span>` : ''}
        </td>
        <td class="loss-bar-cell">${barHtml(item.minutes, maxCur)}</td>
        <td class="num">${item.occurrences} ${item.occurrences === 1 ? 'event' : 'events'}</td>
        <td class="num">${pct(share)}${pillBar(share, { goodMin: 0.08, warnMin: 0.18, invert: true })}</td>
        <td class="num">${trendHtml}</td>
        <td class="loss-bar-cell">${barHtml(item.prevMinutes, maxPrev)}</td>
      </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-loss-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onOpenAsset) onOpenAsset(btn.dataset.lossOpen, btn.dataset.lossBranch);
      });
    });
  }

  /* ── 9. TEEP (Hidden Factory) Dashboard (Screenshot 13) ───────────── */
  const TEEP_CARDS = [
    { id: 'teep', label: 'TEEP', fmt: 'pct', higherIsBetter: true, question: 'How has my TEEP changed over time?', tierOpts: { goodMin: 0.6, warnMin: 0.35 }, sum: (s) => s.teep, pt: (d) => d.teep },
    { id: 'hiddenFactoryMinutes', label: 'Hidden Factory Time', fmt: 'hms', higherIsBetter: false, question: 'How has my Hidden Factory time changed over time?', sum: (s) => s.hiddenFactoryMinutes, pt: (d) => d.hiddenFactoryMinutes },
    { id: 'scheduleLostMinutes', label: 'Schedule Lost Time', fmt: 'hms', higherIsBetter: false, question: 'How has my schedule lost time changed over time?', sum: (s) => s.scheduleLostMinutes, pt: (d) => d.scheduleLostMinutes },
    { id: 'oeeLostMinutes', label: 'OEE Lost Time', fmt: 'hms', higherIsBetter: false, question: 'How has my OEE lost time changed over time?', sum: (s) => s.oeeLostMinutes, pt: (d) => d.oeeLostMinutes },
    { id: 'utilization', label: 'Utilization', fmt: 'pct', higherIsBetter: true, question: 'How has my utilization changed over time?', tierOpts: { goodMin: 0.7, warnMin: 0.4 }, sum: (s) => s.utilization, pt: (d) => d.utilization },
    { id: 'availability', label: 'Availability', fmt: 'pct', higherIsBetter: true, question: 'How has my availability changed over time?', tierOpts: { goodMin: 0.85, warnMin: 0.65 }, sum: (s) => s.availability, pt: (d) => d.availability },
    { id: 'performance', label: 'Performance', fmt: 'pct', higherIsBetter: true, question: 'How has my performance changed over time?', tierOpts: { goodMin: 0.85, warnMin: 0.65 }, sum: (s) => s.performance, pt: (d) => d.performance },
    { id: 'quality', label: 'Quality', fmt: 'pct', higherIsBetter: true, question: 'How has my quality changed over time?', tierOpts: { goodMin: 0.98, warnMin: 0.94 }, sum: (s) => s.quality, pt: (d) => d.quality },
  ];

  function renderTeepDashboard({
    data, selectedMetricId, cardsEl, waterfallEl, waterfallTotalEl, trendTitleEl, chartBoxEl, chartLegendEl,
    onPickMetric, onPickDate, shortDate, displayDate,
  }) {
    if (!data?.summary) {
      cardsEl.innerHTML = '<div class="panel empty" style="grid-column:1/-1"><strong>Loading TEEP analysis…</strong></div>';
      return;
    }
    const s = data.summary;
    const prev = data.previousSummary ?? {};
    const activeCard = TEEP_CARDS.find((c) => c.id === selectedMetricId) ?? TEEP_CARDS[4]; // default Utilization like Screenshot 13!

    cardsEl.innerHTML = TEEP_CARDS.map((card) => {
      const val = card.sum(s);
      const prevVal = card.sum(prev);
      const trend = computeTrendDelta(val, prevVal, card.higherIsBetter);
      const sparkVals = (data.series ?? []).map((d) => card.pt(d));
      const valCls = card.fmt === 'pct' ? tierFor(val, card.tierOpts) : '';
      return `<button type="button" class="teep-card" data-teep-metric="${esc(card.id)}" aria-pressed="${card.id === activeCard.id}">
        <div class="teep-card-head">
          <span>${esc(card.label)}</span>
        </div>
        <div class="teep-card-body">
          <span class="teep-big-val ${valCls}">${esc(formatMetricValue(val, card.fmt))}</span>
          <div class="teep-spark-box">
            <span class="spark-trend">${esc(trend.text)}<span class="trend-dot ${trend.dir}"></span></span>
            ${sparklineSvg(sparkVals)}
          </div>
        </div>
      </button>`;
    }).join('');

    cardsEl.querySelectorAll('[data-teep-metric]').forEach((btn) => {
      btn.addEventListener('click', () => { if (onPickMetric) onPickMetric(btn.dataset.teepMetric); });
    });

    // 24-Hour Capacity Waterfall
    const allMin = Math.max(1, s.allTimeMinutes || 1);
    const prodMin = s.fullyProductiveMinutes || 0;
    const qualLoss = s.sixBigLosses?.rejectLossMinutes || 0;
    const speedLoss = s.sixBigLosses?.speedLossMinutes || 0;
    const availLoss = s.downtimeMinutes || 0;
    const schedLoss = s.scheduleLostMinutes || 0;
    const segs = [
      { cls: 'wf-productive', label: 'Fully Productive (TEEP)', min: prodMin },
      { cls: 'wf-quality', label: 'Quality Loss', min: qualLoss },
      { cls: 'wf-speed', label: 'Speed Loss', min: speedLoss },
      { cls: 'wf-avail', label: 'Availability Loss', min: availLoss },
      { cls: 'wf-schedule', label: 'Schedule Loss (Unscheduled)', min: schedLoss },
    ];
    const totalWf = segs.reduce((sum, x) => sum + x.min, 0) || allMin;
    if (waterfallTotalEl) waterfallTotalEl.textContent = `All Calendar Time: ${hmsText(s.allTimeMinutes)}`;
    waterfallEl.innerHTML = `
      <div class="waterfall-track">
        ${segs.filter((x) => x.min > 0).map((x) => {
          const w = (x.min / totalWf) * 100;
          return `<div class="waterfall-seg ${x.cls}" style="width:${w.toFixed(2)}%" title="${esc(`${x.label}: ${hmsText(x.min)} (${w.toFixed(1)}%)`)}">${w >= 7 ? `${w.toFixed(0)}%` : ''}</div>`;
        }).join('')}
      </div>
      <div class="waterfall-legend" style="margin-top:10px">
        ${segs.map((x) => {
          const w = (x.min / totalWf) * 100;
          return `<span class="legend-item"><span class="legend-swatch ${x.cls}" style="background:${x.cls === 'wf-productive' ? 'var(--state-run)' : x.cls === 'wf-quality' ? '#1b8a99' : x.cls === 'wf-speed' ? 'var(--state-changeover)' : x.cls === 'wf-avail' ? 'var(--state-down)' : '#64748b'}"></span>${esc(x.label)}: <strong>${hmsText(x.min)}</strong> (${w.toFixed(1)}%)</span>`;
        }).join('')}
      </div>`;

    if (trendTitleEl) trendTitleEl.textContent = activeCard.question;
    const pts = (data.series ?? []).map((d) => ({
      label: shortDate(d.date),
      fullLabel: displayDate(d.date),
      date: d.date,
      value: activeCard.pt(d),
    }));
    renderSingleKpiChart({
      container: chartBoxEl,
      legendEl: chartLegendEl,
      points: pts,
      label: activeCard.label,
      fmt: activeCard.fmt,
      style: 'line',
      onPickDate,
    });
  }

  /* ── 10. Interactive Multi-Dimensional Pivot Table (Screenshots 7-9) ─ */
  function createPivotBucket() {
    return {
      planned: 0, allTime: 0, run: 0, plannedDown: 0, unplannedDown: 0, down: 0,
      ideal: 0, perfRun: 0, hasPerf: false, total: 0, good: 0, rejected: 0,
      qualTotal: 0, qualGood: 0, target: 0, stopCount: 0,
    };
  }

  function addDailyToBucket(b, r) {
    b.planned += r.plannedMinutes || 0;
    b.allTime += r.allTimeMinutes || 0;
    b.run += r.runMinutes || 0;
    b.plannedDown += r.plannedDowntime || 0;
    b.unplannedDown += r.unplannedDowntime || 0;
    b.down += r.downtime || 0;
    if (r.hasPerf) { b.ideal += r.idealTimeMinutes || 0; b.perfRun += r.perfRun || 0; b.hasPerf = true; }
    b.total += r.total || 0;
    b.good += r.good || 0;
    b.rejected += r.rejected || 0;
    b.qualTotal += r.qualTotal || 0;
    b.qualGood += r.qualGood || 0;
    b.target += r.target || 0;
  }

  function addHourlyToBucket(b, r) {
    b.run += r.runMinutes || 0;
    b.unplannedDown += (r.downMinutes || 0) + (r.changeoverMinutes || 0);
    b.plannedDown += r.plannedMinutes || 0;
    b.down += r.downtimeMinutes || 0;
    b.planned += (r.runMinutes || 0) + (r.downtimeMinutes || 0);
    b.stopCount += r.stopCount || 0;
  }

  function addLossToBucket(b, r) {
    b.down += r.minutes || 0;
    b.unplannedDown += r.phase === 'unplanned' ? (r.minutes || 0) : 0;
    b.plannedDown += r.phase !== 'unplanned' ? (r.minutes || 0) : 0;
    b.stopCount += r.count || 0;
  }

  function evalBucket(b) {
    const availability = b.planned > 0 ? b.run / b.planned : null;
    const performance = b.hasPerf && b.perfRun > 0 ? b.ideal / b.perfRun : null;
    const quality = b.qualTotal > 0 ? b.qualGood / b.qualTotal : null;
    const oee = availability !== null && performance !== null && quality !== null ? availability * performance * quality : null;
    const util = b.allTime > 0 ? b.planned / b.allTime : null;
    const teep = util !== null && oee !== null ? util * oee : null;
    return {
      oee, availability, performance, quality, teep,
      good: b.good, inCount: b.total, run: b.run, down: b.down,
      stops: b.stopCount,
    };
  }

  const MEASURE_META = {
    oee: { label: 'OEE', fmt: 'pct', pill: true },
    good: { label: 'Good Count', fmt: 'int', pill: false },
    availability: { label: 'Avail.', fmt: 'pct', pill: true },
    performance: { label: 'Perf.', fmt: 'pct', pill: true },
    quality: { label: 'Quality', fmt: 'pct', pill: true, pillOpts: { goodMin: 0.98, warnMin: 0.94 } },
    teep: { label: 'TEEP', fmt: 'pct', pill: true, pillOpts: { goodMin: 0.6, warnMin: 0.35 } },
    inCount: { label: 'In Count', fmt: 'int', pill: false },
    run: { label: 'Run Time', fmt: 'hms', pill: false },
    down: { label: 'Down Time', fmt: 'hms', pill: false },
    stops: { label: 'Stops', fmt: 'int', pill: false },
  };

  function computePivotModel({ pivotData, rowDim, colDim, measures, includeTotals, isRoot, shortDate }) {
    const useHourly = colDim === 'hour';
    const useLosses = rowDim === 'activity';
    const source = useLosses ? (pivotData?.losses ?? []) : useHourly ? (pivotData?.hourly ?? []) : (pivotData?.daily ?? []);
    const addFn = useLosses ? addLossToBucket : useHourly ? addHourlyToBucket : addDailyToBucket;

    let activeMeasures = measures.length ? [...measures] : ['oee', 'good'];
    if (useLosses) {
      activeMeasures = ['down', 'stops'];
    } else if (useHourly) {
      const hourlyAllowed = activeMeasures.filter((m) => ['availability', 'run', 'down'].includes(m));
      activeMeasures = hourlyAllowed.length ? hourlyAllowed : ['availability', 'run', 'down'];
    }

    // Build column keys
    const colOrder = [];
    const colLabels = new Map();
    const colKeyFor = (r) => {
      if (colDim === 'none') return null;
      if (colDim === 'date') return r.date;
      if (colDim === 'dayOfWeek') return r.dayOfWeek;
      if (colDim === 'hour') return String(r.hour).padStart(2, '0');
      if (colDim === 'group') return r.group;
      if (colDim === 'product') return r.product || 'Unspecified';
      return null;
    };
    const colLabelFor = (r, key) => {
      if (colDim === 'date') return shortDate(key);
      if (colDim === 'hour') return `Shift Hr ${Number(key) + 1}`;
      return key;
    };

    const DOW_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const colSet = new Set();
    for (const r of source) {
      const k = colKeyFor(r);
      if (k !== null && !colSet.has(k)) {
        colSet.add(k);
        colOrder.push(k);
        colLabels.set(k, colLabelFor(r, k));
      }
    }
    if (colDim === 'dayOfWeek') {
      colOrder.sort((a, b) => DOW_ORDER.indexOf(a) - DOW_ORDER.indexOf(b));
    } else {
      colOrder.sort();
    }

    // Build row entries (flat or collapsible hierarchy)
    const rows = [];
    const cellKey = (rowId, colKey) => `${rowId}||${colKey ?? '__TOTAL__'}`;
    const buckets = new Map();
    const bump = (rowId, colKey, rec) => {
      const k = cellKey(rowId, colKey);
      let b = buckets.get(k);
      if (!b) { b = createPivotBucket(); buckets.set(k, b); }
      addFn(b, rec);
    };

    if (rowDim === 'hierarchy' && !useLosses) {
      const tree = new Map(); // branch -> group -> machine
      const branchNames = new Map();
      const machineNames = new Map();
      for (const r of source) {
        branchNames.set(r.branchId, r.branchName);
        machineNames.set(r.assetId, `${r.assetName} (${r.assetCode})`);
        if (!tree.has(r.branchId)) tree.set(r.branchId, new Map());
        const gMap = tree.get(r.branchId);
        if (!gMap.has(r.group)) gMap.set(r.group, new Set());
        gMap.get(r.group).add(r.assetId);

        const ck = colKeyFor(r);
        const ids = [
          ...(isRoot ? ['__ALL__'] : []),
          `b:${r.branchId}`,
          `g:${r.branchId}:${r.group}`,
          `m:${r.assetId}`,
        ];
        for (const id of ids) {
          bump(id, '__TOTAL__', r);
          if (ck !== null) bump(id, ck, r);
        }
      }
      if (isRoot && tree.size) rows.push({ id: '__ALL__', label: 'All Plant Branches', level: 0, hasChildren: true, parentId: null });
      for (const [bId, gMap] of tree) {
        const bLevel = isRoot ? 1 : 0;
        rows.push({ id: `b:${bId}`, label: branchNames.get(bId), level: bLevel, hasChildren: true, parentId: isRoot ? '__ALL__' : null });
        for (const [grp, mSet] of gMap) {
          rows.push({ id: `g:${bId}:${grp}`, label: grp, level: bLevel + 1, hasChildren: true, parentId: `b:${bId}` });
          for (const mId of mSet) {
            rows.push({ id: `m:${mId}`, label: machineNames.get(mId), level: bLevel + 2, hasChildren: false, parentId: `g:${bId}:${grp}` });
          }
        }
      }
    } else {
      const rowMap = new Map();
      const rowKeyFor = (r) => {
        if (rowDim === 'machine') return { id: r.assetId, label: `${r.assetName} (${r.assetCode})` };
        if (rowDim === 'group') return { id: r.group, label: r.group };
        if (rowDim === 'product') return { id: r.product || 'Unspecified', label: r.product || 'Unspecified' };
        if (rowDim === 'brand') return { id: r.brand || '—', label: r.brand || '—' };
        if (rowDim === 'activity') return { id: r.activity, label: r.label };
        if (rowDim === 'dayOfWeek') return { id: r.dayOfWeek, label: r.dayOfWeek };
        return { id: r.assetId, label: r.assetName };
      };
      for (const r of source) {
        const rk = rowKeyFor(r);
        if (!rowMap.has(rk.id)) rowMap.set(rk.id, rk.label);
        const ck = colKeyFor(r);
        bump('__ALL__', '__TOTAL__', r);
        bump(rk.id, '__TOTAL__', r);
        if (ck !== null) {
          bump('__ALL__', ck, r);
          bump(rk.id, ck, r);
        }
      }
      if (rowMap.size) rows.push({ id: '__ALL__', label: 'Total (All)', level: 0, hasChildren: false, parentId: null });
      const keys = [...rowMap.keys()];
      if (rowDim === 'dayOfWeek') keys.sort((a, b) => DOW_ORDER.indexOf(a) - DOW_ORDER.indexOf(b));
      else keys.sort((a, b) => rowMap.get(a).localeCompare(rowMap.get(b)));
      for (const id of keys) rows.push({ id, label: rowMap.get(id), level: 1, hasChildren: false, parentId: null });
    }

    const columns = colDim === 'none'
      ? [{ key: '__TOTAL__', label: 'Total', isTotal: true }]
      : [
        ...colOrder.map((k) => ({ key: k, label: colLabels.get(k), isTotal: false })),
        ...(includeTotals ? [{ key: '__TOTAL__', label: 'Total', isTotal: true }] : []),
      ];

    return { rows, columns, activeMeasures, buckets, cellKey };
  }

  function renderPivotTable({ container, pivotData, rowDim, colDim, measures, includeTotals, collapsedSet, onToggle, isRoot, shortDate }) {
    const model = computePivotModel({ pivotData, rowDim, colDim, measures, includeTotals, isRoot, shortDate });
    if (!model.rows.length) {
      container.innerHTML = '<div class="empty"><strong>No pivot data in this period</strong><p>Record shift entries or production inputs, or expand the selected time range.</p></div>';
      return model;
    }

    const rowParentCollapsed = (row) => {
      let cur = row.parentId;
      while (cur) {
        if (collapsedSet.has(cur)) return true;
        const parent = model.rows.find((r) => r.id === cur);
        cur = parent?.parentId ?? null;
      }
      return false;
    };

    const headRow1 = `<tr>
      <th class="pivot-dim-th" rowspan="2">Dimensions</th>
      ${model.columns.map((c) => `<th class="pivot-group-th" colspan="${model.activeMeasures.length}">${esc(c.label)}</th>`).join('')}
    </tr>`;
    const headRow2 = `<tr>
      ${model.columns.map(() => model.activeMeasures.map((m) => `<th class="pivot-sub-th">${esc(MEASURE_META[m]?.label ?? m)}</th>`).join('')).join('')}
    </tr>`;

    const bodyRows = model.rows
      .filter((r) => !rowParentCollapsed(r))
      .map((row) => {
        const isCollapsed = collapsedSet.has(row.id);
        const indent = row.level * 16;
        const toggle = row.hasChildren
          ? `<button type="button" class="tree-toggle" data-pivot-toggle="${esc(row.id)}">${isCollapsed ? '&#9656;' : '&#9662;'}</button>`
          : '<span class="tree-spacer"></span>';
        const cells = model.columns.map((col) => {
          const b = model.buckets.get(model.cellKey(row.id, col.key));
          const ev = b ? evalBucket(b) : null;
          return model.activeMeasures.map((m) => {
            const meta = MEASURE_META[m] ?? { fmt: 'int', pill: false };
            const v = ev ? ev[m] : null;
            const pill = meta.pill && v !== null && Number.isFinite(v) ? pillBar(v, meta.pillOpts) : '';
            return `<td class="pivot-val ${col.isTotal ? 'pivot-total-col' : ''}">${esc(formatMetricValue(v, meta.fmt))}${pill}</td>`;
          }).join('');
        }).join('');
        return `<tr class="level-${row.level}">
          <td class="pivot-dim-td"><span class="tree-cell" style="padding-left:${indent}px">${toggle}<span>${esc(row.label)}</span></span></td>
          ${cells}
        </tr>`;
      }).join('');

    container.innerHTML = `<table class="pivot-table"><thead>${headRow1}${headRow2}</thead><tbody>${bodyRows}</tbody></table>`;
    container.querySelectorAll('[data-pivot-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => { if (onToggle) onToggle(btn.dataset.pivotToggle); });
    });
    return model;
  }

  function buildPivotCsvRows(model) {
    const header = ['Dimension'];
    for (const col of model.columns) {
      for (const m of model.activeMeasures) {
        header.push(`${col.label} — ${MEASURE_META[m]?.label ?? m}`);
      }
    }
    const out = [header];
    for (const row of model.rows) {
      const line = [`${'  '.repeat(row.level)}${row.label}`];
      for (const col of model.columns) {
        const b = model.buckets.get(model.cellKey(row.id, col.key));
        const ev = b ? evalBucket(b) : null;
        for (const m of model.activeMeasures) {
          const meta = MEASURE_META[m] ?? { fmt: 'int' };
          const v = ev ? ev[m] : null;
          line.push(formatMetricValue(v, meta.fmt));
        }
      }
      out.push(line);
    }
    return out;
  }

  global.OeeModules = {
    BUILT_IN_VIEWS,
    TEEP_CARDS,
    hmsText,
    hmsShort,
    hmsCompact,
    pillBar,
    classifyLocalEntry,
    renderAndonScoreboard,
    renderPlantTimeline,
    renderHierarchyTree,
    renderKpiDashboardGrid,
    renderAdvancedAnalytics,
    renderDualAxisPareto,
    renderTopLossesTable,
    renderTeepDashboard,
    renderPivotTable,
    buildPivotCsvRows,
  };
})(window);
