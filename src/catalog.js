'use strict';

let assets = [
  { id: 'M-01', name: 'Pasta Production Machine', group: 'Production', icon: 'machine', unit: 'units' },
  { id: 'M-02', name: 'Spaghetti Production Machine', group: 'Production', icon: 'machine', unit: 'units' },
  { id: 'M-03', name: 'Line 1 Packaging Machine', group: 'Packaging', icon: 'box', unit: 'packs' },
  { id: 'M-04', name: 'Line 2 Packaging Machine', group: 'Packaging', icon: 'box', unit: 'packs' },
  { id: 'M-05', name: 'Spaghetti Packaging Machine', group: 'Packaging', icon: 'box', unit: 'packs' },
];

const activities = {
  production: { label: 'Production run', shortLabel: 'Production', defaultPlan: 'in', category: 'production' },
  startup: { label: 'Start-up', shortLabel: 'Start-up', defaultPlan: 'in', category: 'downtime' },
  setup: { label: 'Setup', shortLabel: 'Setup', defaultPlan: 'in', category: 'downtime' },
  changeover: { label: 'Die changeover', shortLabel: 'Changeover', defaultPlan: 'in', category: 'downtime' },
  maintenance: { label: 'Planned maintenance', shortLabel: 'Maintenance', defaultPlan: '', category: 'downtime' },
  repair: { label: 'Breakdown / repair', shortLabel: 'Breakdown', defaultPlan: 'in', category: 'downtime' },
  heating: { label: 'Heating', shortLabel: 'Heating', defaultPlan: '', category: 'downtime' },
  stabilization: { label: 'Temperature stabilization', shortLabel: 'Temp. stab.', defaultPlan: '', category: 'downtime' },
  shutdown: { label: 'Shutdown', shortLabel: 'Shutdown', defaultPlan: '', category: 'downtime' },
  other: { label: 'Other stop', shortLabel: 'Other stop', defaultPlan: 'in', category: 'downtime' },
};

function plantCalendar(timeZone) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  function dateTime(timestamp) {
    const p = Object.fromEntries(formatter.formatToParts(timestamp).map((part) => [part.type, part.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
  }
  function date(timestamp = Date.now()) { return dateTime(timestamp).slice(0, 10); }
  function offset(timestamp) {
    return (Date.parse(`${dateTime(timestamp)}Z`) - Math.floor(timestamp / 1000) * 1000) / 60_000;
  }
  function parse(value) {
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value)) return NaN;
    const normalized = value.length === 16 ? `${value}:00` : value;
    const utc = Date.parse(`${normalized}Z`);
    if (!Number.isFinite(utc)) return NaN;
    let guess = utc - offset(utc) * 60_000;
    guess = utc - offset(guess) * 60_000;
    return dateTime(guess) === normalized ? guess : NaN;
  }
  return { date, dateTime, offset, parse };
}

if (typeof module !== 'undefined') module.exports = { assets, activities, plantCalendar };
