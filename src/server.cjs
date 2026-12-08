'use strict';

const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFile, spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { assets: defaultAssets, activities, plantCalendar } = require('./catalog.js');

const projectRoot = path.resolve(__dirname, '..');
const publicDir = path.join(projectRoot, 'public');
const host = process.env.OEE_HOST || '127.0.0.1';
const rawPort = process.env.OEE_PORT;
const port = rawPort !== undefined && rawPort !== '' ? Number(rawPort) : 8787;
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error(`Invalid OEE_PORT "${rawPort}". Use an integer between 0 and 65535.`);
}
const timeZone = process.env.OEE_TIME_ZONE || 'Asia/Colombo';
const dataDir = process.env.OEE_DATA_DIR || path.join(projectRoot, 'data');
const certificate = process.env.OEE_CERT;
const privateKey = process.env.OEE_KEY;
if (Boolean(certificate) !== Boolean(privateKey)) throw new Error('Set both OEE_CERT and OEE_KEY to enable HTTPS.');
const protocol = certificate ? 'https' : 'http';
const cookieName = certificate ? '__Host-oee_session' : 'oee_session';
const plant = plantCalendar(timeZone);
const sessionLength = 12 * 60 * 60 * 1000;
const stopMarkLength = 60 * 60 * 1000;
const signingKey = randomBytes(32);
const dummySalt = randomBytes(16).toString('hex');
const derive = promisify(scrypt);
let assets = [];
let assetIds = new Set();
const legacyInputKeys = ['plannedMinutes', 'standard', 'plannedQuantity', 'total', 'rejected'];
const defaultStarterBrands = ['Roza', 'Milan', 'Joyful', 'King'];
const packagingSizes = new Set(['100g', '200g', '400g', '1000g']);
const loopbacks = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
function currentInterfaces() {
  return Object.values(os.networkInterfaces()).flat().filter(Boolean);
}
const allowedHosts = new Set([
  'localhost', ...loopbacks, host.toLowerCase(),
  ...(process.env.OEE_ALLOWED_HOSTS || '').split(',').map((name) => name.trim().toLowerCase()).filter(Boolean),
]);
function isAllowedHost(hostname) {
  const normalized = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (allowedHosts.has(normalized)) return true;
  return currentInterfaces().some((address) => address.address.toLowerCase() === normalized);
}

fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, 'oee.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY, display_name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','operator')),
    asset_ids TEXT NOT NULL, enabled INTEGER NOT NULL CHECK (enabled IN (0,1)), salt TEXT, password_hash TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    digest TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(username), expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY, asset TEXT NOT NULL, work_date TEXT NOT NULL, activity TEXT NOT NULL,
    initial_activity TEXT NOT NULL, inside INTEGER NOT NULL CHECK (inside IN (0,1)),
    start_ms INTEGER NOT NULL, end_ms INTEGER CHECK (end_ms > start_ms), notes TEXT NOT NULL,
    started_by TEXT, stopped_by TEXT, edited_by TEXT, revision INTEGER NOT NULL DEFAULT 1,
    branch_id TEXT NOT NULL DEFAULT 'main'
  );
  CREATE INDEX IF NOT EXISTS entries_by_date ON entries(work_date, start_ms);
  CREATE INDEX IF NOT EXISTS entries_by_asset ON entries(asset, start_ms);
  CREATE TABLE IF NOT EXISTS inputs (
    asset TEXT NOT NULL, work_date TEXT NOT NULL, values_json TEXT NOT NULL,
    branch_id TEXT NOT NULL DEFAULT 'main',
    PRIMARY KEY (asset, work_date)
  );
  CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY, code TEXT, name TEXT NOT NULL, group_name TEXT NOT NULL,
    icon TEXT NOT NULL, unit TEXT NOT NULL, created_at INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1,
    branch_id TEXT NOT NULL DEFAULT 'main'
  );
  CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL, delete_requested INTEGER NOT NULL DEFAULT 0, delete_approved INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS branch_options (
    branch_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('product', 'brand')),
    value TEXT NOT NULL,
    value_key TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (branch_id, kind, value_key)
  );
`);

// Schema migrations for existing installations
try { db.exec('ALTER TABLE equipment ADD COLUMN active INTEGER NOT NULL DEFAULT 1'); } catch { /* exists */ }
try { db.exec("ALTER TABLE equipment ADD COLUMN branch_id TEXT NOT NULL DEFAULT 'main'"); } catch { /* exists */ }
try { db.exec('ALTER TABLE equipment ADD COLUMN code TEXT'); } catch { /* exists */ }
try { db.exec('ALTER TABLE users ADD COLUMN branch_id TEXT'); } catch { /* exists */ }
try { db.exec('ALTER TABLE branches ADD COLUMN delete_requested INTEGER NOT NULL DEFAULT 0'); } catch { /* exists */ }
try { db.exec('ALTER TABLE branches ADD COLUMN delete_approved INTEGER NOT NULL DEFAULT 0'); } catch { /* exists */ }
try { db.exec("ALTER TABLE entries ADD COLUMN branch_id TEXT NOT NULL DEFAULT 'main'"); } catch { /* exists */ }
try { db.exec("ALTER TABLE inputs ADD COLUMN branch_id TEXT NOT NULL DEFAULT 'main'"); } catch { /* exists */ }

db.prepare("INSERT OR IGNORE INTO branches (id, name, created_at) VALUES ('main', 'Main branch', ?)").run(Date.now());
db.prepare("UPDATE users SET branch_id = 'main' WHERE role = 'operator' AND branch_id IS NULL").run();
db.prepare("UPDATE equipment SET active = 0 WHERE group_name = 'Oven'").run();
db.prepare("UPDATE equipment SET code = id WHERE code IS NULL OR code = ''").run();
db.prepare("UPDATE entries SET branch_id = COALESCE((SELECT branch_id FROM equipment WHERE equipment.id = entries.asset), branch_id, 'main')").run();
db.prepare("UPDATE inputs SET branch_id = COALESCE((SELECT branch_id FROM equipment WHERE equipment.id = inputs.asset), branch_id, 'main')").run();

db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS one_active_timer_per_branch_asset ON entries(branch_id, asset) WHERE end_ms IS NULL;
  CREATE INDEX IF NOT EXISTS entries_by_branch_date ON entries(branch_id, work_date, start_ms);
  CREATE INDEX IF NOT EXISTS entries_by_branch_asset ON entries(branch_id, asset, start_ms);
  CREATE INDEX IF NOT EXISTS inputs_by_branch_date ON inputs(branch_id, work_date);
  CREATE UNIQUE INDEX IF NOT EXISTS equipment_branch_code ON equipment(branch_id, code) WHERE active = 1;
  CREATE INDEX IF NOT EXISTS branch_options_lookup ON branch_options(branch_id, kind, value);
`);

function recordBranchOption(branch, kind, rawValue) {
  if (!branch || (kind !== 'product' && kind !== 'brand') || typeof rawValue !== 'string') return;
  const value = rawValue.trim();
  if (!value || value.length > 80) return;
  db.prepare('INSERT OR IGNORE INTO branch_options (branch_id, kind, value, value_key, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(branch, kind, value, value.toLowerCase(), Date.now());
}

function branchOptionsFor(branch) {
  if (!branch) return { products: [], brands: [] };
  const rows = db.prepare('SELECT kind, value FROM branch_options WHERE branch_id = ? ORDER BY value COLLATE NOCASE').all(branch);
  const products = [];
  const brands = [];
  for (const row of rows) {
    if (row.kind === 'product') products.push(row.value);
    else if (row.kind === 'brand') brands.push(row.value);
  }
  return { products, brands };
}

function addBranchOption(branch, body) {
  if (!branch) fail(403, 'Main administrator access is overview and analytics only.');
  const kind = body?.kind === 'product' || body?.kind === 'brand' ? body.kind : '';
  if (!kind) fail(400, 'Choose a valid option category (product or brand).');
  const value = typeof body?.value === 'string' ? body.value.trim() : '';
  if (!value || value.length > 80) fail(400, `Enter a ${kind} name between 1 and 80 characters.`);
  recordBranchOption(branch, kind, value);
  return { kind, value, options: branchOptionsFor(branch) };
}

// Backfill saved products & brands from existing inputs and seed starter brands for Main/Trial branches.
for (const row of db.prepare('SELECT branch_id, values_json FROM inputs').all()) {
  try {
    const parsed = JSON.parse(row.values_json);
    if (Array.isArray(parsed?.productRuns)) {
      for (const run of parsed.productRuns) {
        if (run?.product) recordBranchOption(row.branch_id, 'product', run.product);
        if (run?.brand) recordBranchOption(row.branch_id, 'brand', run.brand);
      }
    }
  } catch { /* ignore malformed historical rows */ }
}
for (const starterBranch of ['main', 'trial']) {
  const exists = db.prepare('SELECT 1 FROM branches WHERE id = ?').get(starterBranch);
  const hasBrands = db.prepare("SELECT 1 FROM branch_options WHERE branch_id = ? AND kind = 'brand' LIMIT 1").get(starterBranch);
  if (exists && !hasBrands) {
    for (const brand of defaultStarterBrands) recordBranchOption(starterBranch, 'brand', brand);
  }
}

// Seed Main branch default equipment only if Main branch has never been initialized with equipment.
const hasMainEquipment = db.prepare("SELECT 1 FROM equipment WHERE branch_id = 'main' LIMIT 1").get();
if (!hasMainEquipment) {
  const insertMainEq = db.prepare("INSERT OR IGNORE INTO equipment (id, code, name, group_name, icon, unit, created_at, branch_id) VALUES (?, ?, ?, ?, ?, ?, ?, 'main')");
  for (const asset of defaultAssets) {
    insertMainEq.run(asset.id, asset.id, asset.name, asset.group, asset.icon, asset.unit, Date.now());
  }
}

function refreshEquipment() {
  assets = db.prepare('SELECT id, COALESCE(code, id) AS code, name, group_name AS "group", icon, unit, branch_id AS branchId FROM equipment WHERE active = 1 ORDER BY code, id').all();
  assetIds = new Set(assets.map((asset) => asset.id));
}
refreshEquipment();

function branchId(value) {
  const id = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id)) fail(400, 'Use a branch ID with 2–31 lowercase letters, numbers, or hyphens.');
  return id;
}
function branchFor(user) { return user.branchId ?? user.branch_id ?? null; }
function isRootUser(user) { return user?.role === 'admin' && branchFor(user) === null; }
function assetsForBranch(id) { return assets.filter((asset) => asset.branchId === id); }
function branchExists(id) { return Boolean(db.prepare('SELECT 1 FROM branches WHERE id = ?').get(id)); }

function resolveActiveBranch(user) {
  return isRootUser(user) ? null : branchFor(user);
}

const staticFiles = new Map([
  ['/', { fullPath: path.join(publicDir, 'index.html'), type: 'text/html; charset=utf-8' }],
  ['/styles.css', { fullPath: path.join(publicDir, 'styles.css'), type: 'text/css; charset=utf-8' }],
  ['/analytics.js', { fullPath: path.join(publicDir, 'analytics.js'), type: 'text/javascript; charset=utf-8' }],
  ['/app.js', { fullPath: path.join(publicDir, 'app.js'), type: 'text/javascript; charset=utf-8' }],
  ['/catalog.js', { fullPath: path.join(__dirname, 'catalog.js'), type: 'text/javascript; charset=utf-8' }],
  ['/favicon.svg', { fullPath: path.join(publicDir, 'favicon.svg'), type: 'image/svg+xml' }],
]);
const staticCache = new Map();
for (const [route, meta] of staticFiles) {
  if (fs.existsSync(meta.fullPath)) staticCache.set(route, { body: fs.readFileSync(meta.fullPath), type: meta.type });
}

const contentPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self'",
  "img-src 'self' data:",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function transaction(operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function shiftDate(date, daysDelta) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + daysDelta);
  return d.toISOString().slice(0, 10);
}

function validWorkDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(400, 'Choose a valid work date.');
  const parsed = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value || value > plant.date()) {
    fail(400, 'Choose today or an earlier work date.');
  }
  return value;
}

function validAsset(value) {
  if (!assetIds.has(value)) fail(400, 'Choose valid equipment.');
  return value;
}

function validEquipmentId(value) {
  const id = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(id)) fail(400, 'Use an equipment ID of up to 32 letters, numbers, underscores, or hyphens.');
  return id;
}

function equipmentFields(body, { requireId = true } = {}) {
  const code = requireId ? validEquipmentId(body.code ?? body.id) : null;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const group = typeof body.group === 'string' ? body.group.trim() : '';
  const unit = typeof body.unit === 'string' ? body.unit.trim().toLowerCase() : '';
  if (!name || name.length > 80) fail(400, 'Enter an equipment name of up to 80 characters.');
  if (!['Production', 'Packaging', 'Other'].includes(group)) fail(400, 'Choose an equipment group.');
  if (!/^[a-z][a-z -]{0,29}$/.test(unit)) fail(400, 'Enter an output unit using up to 30 letters, spaces, or hyphens.');
  const icon = group === 'Packaging' ? 'box' : 'machine';
  return { code, name, group, unit, icon };
}

function allocateEquipmentStorageId(branch, code) {
  const prefix = branch.toUpperCase();
  const base = branch === 'main'
    ? code
    : (code.startsWith(`${prefix}-`) ? code : `${prefix}-${code}`);
  let candidate = base;
  let suffix = 2;
  while (db.prepare('SELECT 1 FROM equipment WHERE id = ?').get(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
}

function authorizedAsset(user, value, activeBranch) {
  const asset = validAsset(value);
  const equipment = assets.find((item) => item.id === asset);
  const scopeBranch = isRootUser(user) ? activeBranch : branchFor(user);
  if (!equipment || !scopeBranch || scopeBranch !== equipment.branchId) {
    fail(403, 'This equipment belongs to a different branch.');
  }
  if (user.role !== 'admin' && !user.assetIds.includes(asset)) {
    fail(403, 'This equipment is assigned to a different operator.');
  }
  return asset;
}

function createEquipment(body, activeBranch) {
  const equipment = equipmentFields(body);
  if (!activeBranch) fail(403, 'Choose a branch before managing equipment.');
  let storageId;
  transaction(() => {
    const duplicate = db.prepare('SELECT 1 FROM equipment WHERE branch_id = ? AND code = ? AND active = 1').get(activeBranch, equipment.code);
    if (duplicate) fail(409, `Equipment ID "${equipment.code}" is already in use in this branch.`);
    storageId = allocateEquipmentStorageId(activeBranch, equipment.code);
    db.prepare('INSERT INTO equipment (id, code, name, group_name, icon, unit, created_at, branch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(storageId, equipment.code, equipment.name, equipment.group, equipment.icon, equipment.unit, Date.now(), activeBranch);
    refreshEquipment();
  });
  return { id: storageId, ...equipment, branchId: activeBranch };
}

function updateEquipment(body, user, activeBranch) {
  const id = authorizedAsset(user, body.id, activeBranch);
  const fields = equipmentFields(body, { requireId: false });
  transaction(() => {
    const changed = db.prepare('UPDATE equipment SET name = ?, group_name = ?, icon = ?, unit = ? WHERE id = ? AND branch_id = ? AND active = 1')
      .run(fields.name, fields.group, fields.icon, fields.unit, id, activeBranch);
    if (!changed.changes) fail(404, 'This equipment was not found.');
    refreshEquipment();
  });
  const updated = assets.find((item) => item.id === id);
  return updated ?? { id, ...fields };
}

function deleteEquipment(value, user, activeBranch) {
  const id = authorizedAsset(user, value, activeBranch);
  transaction(() => {
    const used = db.prepare('SELECT 1 FROM entries WHERE branch_id = ? AND asset = ? UNION SELECT 1 FROM inputs WHERE branch_id = ? AND asset = ? LIMIT 1')
      .get(activeBranch, id, activeBranch, id);
    if (used) fail(409, 'This equipment has recorded time or production data and cannot be deleted.');
    const users = db.prepare("SELECT username, asset_ids FROM users WHERE role = 'operator' AND branch_id = ?").all(activeBranch);
    for (const account of users) {
      const current = JSON.parse(account.asset_ids);
      const assigned = current.filter((asset) => asset !== id);
      if (assigned.length !== current.length) {
        db.prepare('UPDATE users SET asset_ids = ?, enabled = CASE WHEN ? = 0 THEN 0 ELSE enabled END WHERE username = ?')
          .run(JSON.stringify(assigned), assigned.length, account.username);
      }
    }
    const deleted = db.prepare('DELETE FROM equipment WHERE id = ? AND branch_id = ?').run(id, activeBranch);
    if (!deleted.changes) fail(404, 'This equipment was not found.');
    refreshEquipment();
  });
  return { id };
}

function activityFields({ type, inside, notes = '' }) {
  if (typeof type !== 'string' || !Object.hasOwn(activities, type)) fail(400, 'Select an activity.');
  if (typeof inside !== 'boolean') fail(400, 'Choose planned or unplanned downtime.');
  if (typeof notes !== 'string' || notes.length > 500) fail(400, 'Keep notes within 500 characters.');
  return { type, inside: Number(inside), notes: notes.trim() };
}

function validId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9-]{1,100}$/.test(value)) fail(400, 'Choose a valid timer or time entry.');
  return value;
}

function validRevision(value) {
  if (!Number.isSafeInteger(value) || value < 1) fail(400, 'Reopen the time entry and try again.');
  return value;
}

function interval(start, end, allowOpen = false) {
  const now = Date.now();
  if (!Number.isSafeInteger(start) || start < 0 || start > now) fail(400, 'Enter a start time at or before the current time.');
  if (allowOpen && end === null) return;
  if (!Number.isSafeInteger(end) || end <= start || end > now) fail(400, 'Enter an end time after the start time and at or before the current time.');
}

// Strict branch-scoped non-overlapping time enforcement
function ensureFree(branch, asset, start, end, exemptId = '') {
  const conflict = db.prepare(`SELECT id, end_ms FROM entries
    WHERE branch_id = ? AND asset = ? AND id <> ?
      AND (end_ms IS NULL OR end_ms > ?) AND start_ms < ?
    LIMIT 1`).get(branch, asset, exemptId, start, end ?? Number.MAX_SAFE_INTEGER);
  if (conflict) {
    fail(409, conflict.end_ms === null
      ? 'This machine already has an active timer in this branch. Stop it before recording overlapping time.'
      : 'This time overlaps another entry for this machine in this branch. Adjust the times first.');
  }
}

function addEntry({ id = randomUUID(), branch, asset, date, fields, start, end, initialActivity = fields.type, startedBy = null, stoppedBy = null, editedBy = null }) {
  db.prepare(`INSERT INTO entries (id, branch_id, asset, work_date, activity, initial_activity, inside, start_ms, end_ms, notes, started_by, stopped_by, edited_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, branch, asset, date, fields.type, initialActivity, fields.inside, start, end, fields.notes, startedBy, stoppedBy, editedBy);
  return id;
}

function getActive(branch, asset, id) {
  const entry = db.prepare('SELECT * FROM entries WHERE branch_id = ? AND asset = ? AND end_ms IS NULL').get(branch, asset);
  if (!entry || entry.id !== id) fail(409, 'The active timer changed. Refresh the equipment and try again.');
  return entry;
}

function entryView(row) {
  return {
    id: row.id, branchId: row.branch_id, asset: row.asset, date: row.work_date, type: row.activity, initialType: row.initial_activity,
    inside: Boolean(row.inside), start: row.start_ms, end: row.end_ms, notes: row.notes,
    startedBy: row.started_by, stoppedBy: row.stopped_by, editedBy: row.edited_by, revision: row.revision,
  };
}

function validInputs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(400, 'Enter valid production inputs.');
  if (!Array.isArray(raw.productRuns)) {
    const values = {};
    for (const key of legacyInputKeys) {
      const value = raw[key] ?? null;
      if (value !== null && (!Number.isFinite(value) || value < 0)) fail(400, 'Enter non-negative numbers for production inputs.');
      if (value !== null && legacyInputKeys.indexOf(key) > 1 && !Number.isSafeInteger(value)) fail(400, 'Enter output as whole numbers within the supported range.');
      values[key] = value;
    }
    if (values.standard === 0) fail(400, 'Enter a standard rate or cycle above zero, or leave it blank.');
    if (values.rejected !== null && values.total !== null && values.rejected > values.total) fail(400, 'Rejected output cannot exceed total output.');
    return values;
  }
  if (raw.productRuns.length > 100) fail(400, 'Save up to 100 product runs at one time.');
  const productRuns = raw.productRuns.map((run, index) => {
    if (!run || typeof run !== 'object' || Array.isArray(run)) fail(400, `Product run ${index + 1} is invalid.`);
    const text = (key, label, required = false) => {
      const value = typeof run[key] === 'string' ? run[key].trim() : '';
      if (value.length > 80) fail(400, `${label} must be 80 characters or fewer.`);
      if (required && !value) fail(400, `Enter ${label.toLowerCase()} for product run ${index + 1}.`);
      return value;
    };
    const number = (key, label, whole = false, required = false) => {
      const value = run[key] ?? null;
      if (value === null && !required) return null;
      if (!Number.isFinite(value) || value < 0 || (whole && !Number.isSafeInteger(value))) fail(400, `Enter a valid ${label} for product run ${index + 1}.`);
      return value;
    };
    const plannedMinutes = number('plannedMinutes', 'planned time', false, true);
    const idealCycleSeconds = number('idealCycleSeconds', 'ideal cycle time', false, true);
    const plannedQuantity = number('plannedQuantity', 'planned quantity', true);
    const total = number('total', 'total output', true);
    const rejected = number('rejected', 'rejected output', true);
    if (idealCycleSeconds <= 0) fail(400, `Ideal cycle time must be above zero for product run ${index + 1}.`);
    if (rejected !== null && total !== null && rejected > total) fail(400, 'Rejected output cannot exceed total output.');
    const brand = text('brand', 'brand');
    const packSize = text('packSize', 'packaging size');
    if (packSize && !packagingSizes.has(packSize)) fail(400, 'Choose an approved packaging size.');
    return {
      id: text('id', 'Product run ID') || randomUUID(),
      name: text('name', 'product run name'),
      product: text('product', 'product'),
      brand,
      packSize,
      plannedMinutes,
      idealCycleSeconds,
      plannedQuantity,
      total,
      rejected,
    };
  });
  return { productRuns };
}

function saveInputs(branch, asset, date, values) {
  if ((Array.isArray(values.productRuns) && values.productRuns.length === 0) || (!values.productRuns && Object.values(values).every((value) => value === null))) {
    db.prepare('DELETE FROM inputs WHERE branch_id = ? AND asset = ? AND work_date = ?').run(branch, asset, date);
  } else {
    db.prepare('INSERT INTO inputs (asset, work_date, values_json, branch_id) VALUES (?, ?, ?, ?) ON CONFLICT(asset, work_date) DO UPDATE SET values_json = excluded.values_json, branch_id = excluded.branch_id')
      .run(asset, date, JSON.stringify(values), branch);
    if (Array.isArray(values.productRuns)) {
      for (const run of values.productRuns) {
        if (run?.product) recordBranchOption(branch, 'product', run.product);
        if (run?.brand) recordBranchOption(branch, 'brand', run.brand);
      }
    }
  }
}

function computeAssetDayStats(asset, entries, savedValues, now) {
  const values = savedValues ?? {};
  const runs = Array.isArray(values.productRuns) ? values.productRuns : null;
  const sumRuns = (key) => runs?.some((item) => item[key] !== null && item[key] !== undefined)
    ? runs.reduce((sum, item) => sum + (item[key] ?? 0), 0) : null;
  const plannedMinutes = runs ? sumRuns('plannedMinutes') : (values.plannedMinutes ?? null);
  const plannedQuantity = runs ? sumRuns('plannedQuantity') : (values.plannedQuantity ?? null);
  const total = runs ? sumRuns('total') : (values.total ?? null);
  const rejected = runs ? sumRuns('rejected') : (values.rejected ?? null);
  let plannedDowntimeMs = 0;
  let unplannedDowntimeMs = 0;
  for (const entry of entries) {
    if (entry.activity === 'production') continue;
    const duration = Math.max(0, (entry.end_ms ?? now) - entry.start_ms);
    if (entry.inside) plannedDowntimeMs += duration;
    else unplannedDowntimeMs += duration;
  }
  const plannedDowntime = plannedDowntimeMs / 60_000;
  const unplannedDowntime = unplannedDowntimeMs / 60_000;
  const downtime = plannedDowntime + unplannedDowntime;
  const run = plannedMinutes === null ? null : Math.max(0, plannedMinutes - downtime);
  const availability = plannedMinutes > 0 ? run / plannedMinutes : null;
  const idealTimeMinutes = runs
    ? runs.reduce((sum, item) => sum + ((item.total ?? 0) * item.idealCycleSeconds / 60), 0)
    : (values.standard > 0 && total !== null
      ? (asset.group === 'Oven' ? total * values.standard : total * 60 / values.standard)
      : null);
  const hasPerfOutput = runs ? runs.some((item) => item.total !== null) : (values.standard > 0 && total !== null);
  const performance = run > 0 && hasPerfOutput && idealTimeMinutes !== null ? idealTimeMinutes / run : null;
  const good = total === null || rejected === null ? null : Math.max(0, total - rejected);
  const quality = total > 0 && good !== null ? good / total : null;
  const oee = availability !== null && performance !== null && quality !== null ? availability * performance * quality : null;
  return {
    plannedMinutes,
    plannedQuantity,
    total,
    rejected,
    good,
    run,
    plannedDowntime,
    unplannedDowntime,
    downtime,
    idealTimeMinutes: hasPerfOutput ? idealTimeMinutes : null,
    hasPerfOutput,
    availability,
    performance,
    quality,
    oee,
    hasInputs: Boolean(savedValues),
    hasTime: entries.length > 0,
  };
}

function aggregateAssetStats(equipmentList, date, now, scopeBranchId = null) {
  let planned = 0;
  let run = 0;
  let plannedDowntime = 0;
  let unplannedDowntime = 0;
  let perfRun = 0;
  let ideal = 0;
  let hasPerf = false;
  let qualTotal = 0;
  let qualGood = 0;
  let targetTotal = 0;
  let producedTotal = 0;
  let rejectedTotal = 0;
  let goodTotal = 0;
  let completed = 0;
  let withOee = 0;
  let activeTimers = 0;
  let runningTimers = 0;
  let downtimeTimers = 0;

  const perMachine = [];
  const entriesByAsset = new Map();
  const inputsByAsset = new Map();

  if (equipmentList.length) {
    const dayEntries = scopeBranchId
      ? db.prepare('SELECT * FROM entries WHERE branch_id = ? AND work_date = ? ORDER BY start_ms').all(scopeBranchId, date)
      : db.prepare('SELECT * FROM entries WHERE work_date = ? ORDER BY start_ms').all(date);
    for (const row of dayEntries) {
      if (!entriesByAsset.has(row.asset)) entriesByAsset.set(row.asset, []);
      entriesByAsset.get(row.asset).push(row);
    }
    const dayInputs = scopeBranchId
      ? db.prepare('SELECT asset, values_json FROM inputs WHERE branch_id = ? AND work_date = ?').all(scopeBranchId, date)
      : db.prepare('SELECT asset, values_json FROM inputs WHERE work_date = ?').all(date);
    for (const row of dayInputs) inputsByAsset.set(row.asset, JSON.parse(row.values_json));
  }

  const openTimers = new Map();
  const openRows = scopeBranchId
    ? db.prepare('SELECT asset, activity FROM entries WHERE branch_id = ? AND end_ms IS NULL').all(scopeBranchId)
    : db.prepare('SELECT asset, activity FROM entries WHERE end_ms IS NULL').all();
  for (const row of openRows) openTimers.set(row.asset, row.activity);

  for (const asset of equipmentList) {
    const entries = entriesByAsset.get(asset.id) ?? [];
    const saved = inputsByAsset.get(asset.id) ?? null;
    const stats = computeAssetDayStats(asset, entries, saved, now);
    const activeActivity = openTimers.get(asset.id) ?? null;
    if (activeActivity) {
      activeTimers++;
      if (activeActivity === 'production') runningTimers++;
      else downtimeTimers++;
    }
    plannedDowntime += stats.plannedDowntime;
    unplannedDowntime += stats.unplannedDowntime;
    if (stats.plannedMinutes !== null) {
      planned += stats.plannedMinutes;
      run += stats.run ?? 0;
      completed++;
    }
    if (stats.hasPerfOutput && stats.run > 0 && stats.idealTimeMinutes !== null) {
      perfRun += stats.run;
      ideal += stats.idealTimeMinutes;
      hasPerf = true;
    }
    if (stats.total !== null && stats.good !== null) {
      qualTotal += stats.total;
      qualGood += stats.good;
    }
    targetTotal += stats.plannedQuantity ?? 0;
    producedTotal += stats.total ?? 0;
    rejectedTotal += stats.rejected ?? 0;
    goodTotal += stats.good ?? (stats.total !== null ? Math.max(0, stats.total - (stats.rejected ?? 0)) : 0);
    if (stats.oee !== null) withOee++;
    perMachine.push({ asset, stats, activeActivity });
  }

  const availability = planned > 0 ? run / planned : null;
  const performance = hasPerf && perfRun > 0 ? ideal / perfRun : null;
  const quality = qualTotal > 0 ? qualGood / qualTotal : null;
  const oee = availability !== null && performance !== null && quality !== null ? availability * performance * quality : null;

  return {
    equipment: equipmentList.length,
    completed,
    withOee,
    activeTimers,
    runningTimers,
    downtimeTimers,
    idleMachines: Math.max(0, equipmentList.length - activeTimers),
    plannedMinutes: planned,
    runMinutes: run,
    plannedDowntime,
    unplannedDowntime,
    downtime: plannedDowntime + unplannedDowntime,
    availability,
    performance,
    quality,
    oee,
    totals: { target: targetTotal, total: producedTotal, good: goodTotal, rejected: rejectedTotal },
    perMachine,
  };
}

function branchOverview(date) {
  const now = Date.now();
  return db.prepare('SELECT id, name, delete_requested AS deleteRequested, delete_approved AS deleteApproved FROM branches ORDER BY CASE WHEN id = \'main\' THEN 0 WHEN id = \'trial\' THEN 1 ELSE 2 END, name').all().map((branch) => {
    const equipment = assetsForBranch(branch.id);
    const agg = aggregateAssetStats(equipment, date, now, branch.id);
    const operators = db.prepare("SELECT COUNT(*) AS count FROM users WHERE branch_id = ? AND role = 'operator'").get(branch.id).count;
    return {
      ...branch,
      equipment: agg.equipment,
      operators,
      completed: agg.withOee,
      withInputs: agg.completed,
      activeTimers: agg.activeTimers,
      runningTimers: agg.runningTimers,
      downtimeTimers: agg.downtimeTimers,
      plannedMinutes: agg.plannedMinutes,
      runMinutes: agg.runMinutes,
      downtimeMinutes: agg.downtime,
      availability: agg.availability,
      performance: agg.performance,
      quality: agg.quality,
      oee: agg.oee,
      totals: agg.totals,
    };
  });
}

function branchDetail(id, date, daysCount = 7) {
  if (!branchExists(id)) fail(404, 'This branch was not found.');
  const now = Date.now();
  const overview = branchOverview(date).find((branch) => branch.id === id);
  const products = new Map();
  const equipment = assetsForBranch(id);
  const machines = equipment.map((asset) => {
    const row = db.prepare('SELECT values_json FROM inputs WHERE branch_id = ? AND asset = ? AND work_date = ?').get(id, asset.id, date);
    const entries = db.prepare('SELECT * FROM entries WHERE branch_id = ? AND asset = ? AND work_date = ?').all(id, asset.id, date);
    const saved = row ? JSON.parse(row.values_json) : null;
    const stats = computeAssetDayStats(asset, entries, saved, now);
    let target = 0; let total = 0; let rejected = 0;
    if (saved) {
      const runs = Array.isArray(saved.productRuns) ? saved.productRuns : [];
      target = runs.reduce((sum, run) => sum + (run.plannedQuantity ?? 0), 0);
      total = runs.reduce((sum, run) => sum + (run.total ?? 0), 0);
      rejected = runs.reduce((sum, run) => sum + (run.rejected ?? 0), 0);
      if (!runs.length && (saved.total || saved.plannedQuantity)) {
        target = saved.plannedQuantity ?? 0;
        total = saved.total ?? 0;
        rejected = saved.rejected ?? 0;
      }
      for (const run of runs) {
        const label = asset.group === 'Packaging'
          ? [run.product, run.brand, run.packSize].filter(Boolean).join(' · ') || 'Unspecified package'
          : run.product || 'Unspecified product';
        const item = products.get(label) ?? { label, target: 0, total: 0, rejected: 0 };
        item.target += run.plannedQuantity ?? 0;
        item.total += run.total ?? 0;
        item.rejected += run.rejected ?? 0;
        products.set(label, item);
      }
    }
    return {
      id: asset.id, code: asset.code, name: asset.name, group: asset.group, unit: asset.unit,
      target, total, rejected, good: Math.max(0, total - rejected),
      availability: stats.availability, performance: stats.performance, quality: stats.quality, oee: stats.oee,
      downtime: stats.downtime,
    };
  });
  const totals = machines.reduce(
    (sum, machine) => ({
      target: sum.target + machine.target,
      total: sum.total + machine.total,
      rejected: sum.rejected + machine.rejected,
      good: sum.good + machine.good,
    }),
    { target: 0, total: 0, rejected: 0, good: 0 },
  );
  const subAdmins = db.prepare("SELECT username, display_name AS displayName FROM users WHERE branch_id = ? AND role = 'admin' ORDER BY username").all(id);
  const analytics = branchAnalytics(id, date, daysCount, null);
  return { ...overview, date, days: daysCount, totals, products: [...products.values()], machines, subAdmins, analytics };
}

const CHANGEOVER_ACTIVITIES = new Set(['changeover', 'setup', 'startup']);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function classifyEntry(activity, inside) {
  if (activity === 'production') return { state: 'running', phase: 'production', stateLabel: 'Running' };
  if (CHANGEOVER_ACTIVITIES.has(activity)) return { state: 'changeover', phase: 'changeover', stateLabel: 'Changeover' };
  if (inside) return { state: 'planned', phase: 'planned', stateLabel: 'Planned Stop' };
  return { state: 'down', phase: 'unplanned', stateLabel: 'Down' };
}

function dayOfWeekLabel(dateStr) {
  const idx = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  return DAY_NAMES[idx] ?? 'Mon';
}

function daysBetweenInclusive(startDate, endDate) {
  const diff = Math.round((Date.parse(`${endDate}T12:00:00Z`) - Date.parse(`${startDate}T12:00:00Z`)) / 86_400_000);
  return Math.max(1, diff + 1);
}

function resolveDateRange(endDate, daysParam, rawStartDate) {
  if (rawStartDate) {
    const start = validWorkDate(rawStartDate);
    if (start > endDate) fail(400, 'Start date must be on or before end date.');
    const days = Math.min(90, daysBetweenInclusive(start, endDate));
    const clampedStart = shiftDate(endDate, -(days - 1));
    const prevEndDate = shiftDate(clampedStart, -1);
    const prevStartDate = shiftDate(prevEndDate, -(days - 1));
    return { startDate: clampedStart, endDate, days, prevStartDate, prevEndDate };
  }
  const parsed = Number(daysParam || 7);
  const days = Number.isInteger(parsed) ? Math.min(90, Math.max(1, parsed)) : 7;
  const startDate = shiftDate(endDate, -(days - 1));
  const prevEndDate = shiftDate(startDate, -1);
  const prevStartDate = shiftDate(prevEndDate, -(days - 1));
  return { startDate, endDate, days, prevStartDate, prevEndDate };
}

function downtimeBreakdown(branch, assetIdList, startDate, endDate, now) {
  if (!assetIdList.length) return [];
  const assetSet = new Set(assetIdList);
  const rows = branch
    ? db.prepare('SELECT asset, activity, inside, start_ms, end_ms FROM entries WHERE branch_id = ? AND work_date >= ? AND work_date <= ? AND activity <> ?')
      .all(branch, startDate, endDate, 'production')
    : db.prepare('SELECT asset, activity, inside, start_ms, end_ms FROM entries WHERE work_date >= ? AND work_date <= ? AND activity <> ?')
      .all(startDate, endDate, 'production');
  const buckets = new Map();
  let totalMinutes = 0;
  for (const row of rows) {
    if (!assetSet.has(row.asset)) continue;
    const minutes = Math.max(0, (row.end_ms ?? now) - row.start_ms) / 60_000;
    if (minutes <= 0) continue;
    totalMinutes += minutes;
    const cls = classifyEntry(row.activity, Boolean(row.inside));
    const entry = buckets.get(row.activity) ?? {
      type: row.activity,
      label: activities[row.activity]?.label ?? row.activity,
      shortLabel: activities[row.activity]?.shortLabel ?? row.activity,
      state: cls.state,
      phase: cls.phase,
      minutes: 0,
      plannedMinutes: 0,
      unplannedMinutes: 0,
      count: 0,
    };
    entry.minutes += minutes;
    if (row.inside) entry.plannedMinutes += minutes;
    else entry.unplannedMinutes += minutes;
    entry.count++;
    buckets.set(row.activity, entry);
  }
  let cumulative = 0;
  return [...buckets.values()]
    .sort((a, b) => b.minutes - a.minutes)
    .map((item) => {
      cumulative += item.minutes;
      return {
        ...item,
        share: totalMinutes > 0 ? item.minutes / totalMinutes : 0,
        cumulativeMinutes: cumulative,
        cumulativePct: totalMinutes > 0 ? cumulative / totalMinutes : 0,
      };
    });
}

function emptyMetricsAccumulator() {
  return {
    machineDays: 0,
    allTimeMinutes: 0,
    plannedMinutes: 0,
    runMinutes: 0,
    plannedDowntime: 0,
    unplannedDowntime: 0,
    downtime: 0,
    perfRun: 0,
    idealMinutes: 0,
    hasPerf: false,
    qualTotal: 0,
    qualGood: 0,
    target: 0,
    produced: 0,
    good: 0,
    rejected: 0,
    withInputs: 0,
    withOee: 0,
    totalEntries: 0,
    unplannedStopCount: 0,
    plannedStopCount: 0,
    totalStopCount: 0,
    smallStopCount: 0,
    breakdownLossMin: 0,
    changeoverLossMin: 0,
    plannedStopLossMin: 0,
    smallStopLossMin: 0,
    speedLossMin: 0,
    rejectLossMin: 0,
    idealCycleWeightedSum: 0,
    idealCycleWeight: 0,
    idealCycleFallbackSum: 0,
    idealCycleFallbackCount: 0,
  };
}

function accumulateMachineDay(acc, asset, entries, saved, now) {
  const stats = computeAssetDayStats(asset, entries, saved, now);
  acc.machineDays++;
  acc.allTimeMinutes += Math.max(1440, stats.plannedMinutes ?? 0);
  acc.plannedDowntime += stats.plannedDowntime;
  acc.unplannedDowntime += stats.unplannedDowntime;
  acc.downtime += stats.downtime;
  acc.totalEntries += entries.length;

  for (const e of entries) {
    if (e.activity === 'production') continue;
    const durMin = Math.max(0, (e.end_ms ?? now) - e.start_ms) / 60_000;
    acc.totalStopCount++;
    if (e.inside) acc.plannedStopCount++;
    else acc.unplannedStopCount++;

    if (CHANGEOVER_ACTIVITIES.has(e.activity)) {
      acc.changeoverLossMin += durMin;
    } else if (e.inside) {
      acc.plannedStopLossMin += durMin;
    } else if (durMin < 5) {
      acc.smallStopLossMin += durMin;
      acc.smallStopCount++;
    } else {
      acc.breakdownLossMin += durMin;
    }
  }

  if (stats.plannedMinutes !== null) {
    acc.plannedMinutes += stats.plannedMinutes;
    acc.runMinutes += stats.run ?? 0;
    acc.withInputs++;
  }
  if (stats.hasPerfOutput && stats.run > 0 && stats.idealTimeMinutes !== null) {
    acc.perfRun += stats.run;
    acc.idealMinutes += stats.idealTimeMinutes;
    acc.hasPerf = true;
    acc.speedLossMin += Math.max(0, stats.run - stats.idealTimeMinutes);
    if (stats.total > 0 && stats.rejected > 0) {
      acc.rejectLossMin += (stats.rejected / stats.total) * stats.idealTimeMinutes;
    }
  }
  if (saved?.productRuns?.length) {
    for (const r of saved.productRuns) {
      if (r.idealCycleSeconds > 0) {
        if (r.total > 0) {
          acc.idealCycleWeightedSum += r.idealCycleSeconds * r.total;
          acc.idealCycleWeight += r.total;
        } else {
          acc.idealCycleFallbackSum += r.idealCycleSeconds;
          acc.idealCycleFallbackCount++;
        }
      }
    }
  }
  if (stats.total !== null && stats.good !== null) {
    acc.qualTotal += stats.total;
    acc.qualGood += stats.good;
  }
  acc.target += stats.plannedQuantity ?? 0;
  acc.produced += stats.total ?? 0;
  acc.rejected += stats.rejected ?? 0;
  acc.good += stats.good ?? (stats.total !== null ? Math.max(0, stats.total - (stats.rejected ?? 0)) : 0);
  if (stats.oee !== null) acc.withOee++;
  return stats;
}

function finalizeMetrics(acc) {
  const availability = acc.plannedMinutes > 0 ? acc.runMinutes / acc.plannedMinutes : null;
  const performance = acc.hasPerf && acc.perfRun > 0 ? acc.idealMinutes / acc.perfRun : null;
  const quality = acc.qualTotal > 0 ? acc.qualGood / acc.qualTotal : null;
  const oee = availability !== null && performance !== null && quality !== null
    ? availability * performance * quality
    : null;

  const notScheduledMinutes = Math.max(0, acc.allTimeMinutes - acc.plannedMinutes);
  const utilization = acc.allTimeMinutes > 0 ? acc.plannedMinutes / acc.allTimeMinutes : null;
  const teep = utilization !== null && oee !== null ? utilization * oee : null;
  const fullyProductiveMinutes = acc.plannedMinutes > 0 && oee !== null ? acc.plannedMinutes * oee : 0;
  const scheduleLostMinutes = notScheduledMinutes;
  const oeeLostMinutes = acc.plannedMinutes > 0 && oee !== null
    ? Math.max(0, acc.plannedMinutes - fullyProductiveMinutes)
    : acc.downtime;
  const hiddenFactoryMinutes = scheduleLostMinutes + oeeLostMinutes;

  const manufacturingMinutes = acc.runMinutes + acc.unplannedDowntime;
  const percentRun = acc.plannedMinutes > 0 ? acc.runMinutes / acc.plannedMinutes : null;
  const percentDown = acc.plannedMinutes > 0 ? acc.unplannedDowntime / acc.plannedMinutes : null;
  const percentPlannedStop = acc.plannedMinutes > 0 ? acc.plannedDowntime / acc.plannedMinutes : null;

  const mtbfMinutes = acc.unplannedStopCount > 0 ? acc.runMinutes / acc.unplannedStopCount : null;
  const mttrMinutes = acc.unplannedStopCount > 0 ? acc.unplannedDowntime / acc.unplannedStopCount : null;

  const inSpeedPph = acc.runMinutes > 0 && acc.produced > 0 ? (acc.produced / acc.runMinutes) * 60 : null;
  const goodSpeedPph = acc.runMinutes > 0 && acc.good > 0 ? (acc.good / acc.runMinutes) * 60 : null;
  const rejectSpeedPph = acc.runMinutes > 0 ? (acc.rejected / acc.runMinutes) * 60 : null;

  const idealCycleSeconds = acc.idealCycleWeight > 0
    ? acc.idealCycleWeightedSum / acc.idealCycleWeight
    : (acc.idealCycleFallbackCount > 0 ? acc.idealCycleFallbackSum / acc.idealCycleFallbackCount : null);
  const avgCycleSeconds = acc.produced > 0 && acc.runMinutes > 0 ? (acc.runMinutes * 60) / acc.produced : null;
  const runCycleLostMinutes = acc.hasPerf ? (acc.perfRun - acc.idealMinutes) : 0;

  const goalCount = acc.target;
  const actualCount = acc.produced;
  const goodCountLeft = goalCount > 0 ? Math.max(0, goalCount - acc.good) : null;
  const efficiency = goalCount > 0 ? actualCount / goalCount : null;
  const percentVariance = efficiency !== null ? efficiency - 1 : null;
  const countVariance = goalCount > 0 ? actualCount - goalCount : null;
  const percentDone = goalCount > 0 ? Math.min(1, acc.good / goalCount) : null;

  const lossBase = acc.plannedMinutes > 0 ? acc.plannedMinutes : null;
  const pctOfPlan = (m) => (lossBase ? m / lossBase : null);

  return {
    machineDays: acc.machineDays,
    withInputs: acc.withInputs,
    withOee: acc.withOee,
    totalEntries: acc.totalEntries,
    // Core OEE
    availability,
    performance,
    quality,
    oee,
    availabilityLoss: availability !== null ? Math.max(0, 1 - availability) : null,
    performanceLoss: performance !== null ? Math.max(0, 1 - performance) : null,
    qualityLoss: quality !== null ? Math.max(0, 1 - quality) : null,
    // Counts & Speed
    inCount: acc.produced,
    goodCount: acc.good,
    rejectCount: acc.rejected,
    percentGood: quality,
    percentReject: acc.qualTotal > 0 ? (acc.qualTotal - acc.qualGood) / acc.qualTotal : null,
    inSpeedPph,
    goodSpeedPph,
    rejectSpeedPph,
    // Cycles
    idealTimeMinutes: acc.hasPerf ? acc.idealMinutes : null,
    idealCycleSeconds,
    avgCycleSeconds,
    cycleLostMinutes: acc.speedLossMin,
    runCycleLostMinutes,
    smallStopCount: acc.smallStopCount,
    smallStopMinutes: acc.smallStopLossMin,
    // Production Time & Reliability
    allTimeMinutes: acc.allTimeMinutes,
    plannedMinutes: acc.plannedMinutes,
    manufacturingMinutes,
    runMinutes: acc.runMinutes,
    downMinutes: acc.unplannedDowntime,
    plannedStopMinutes: acc.plannedDowntime,
    downtimeMinutes: acc.downtime,
    notScheduledMinutes,
    percentRun,
    percentDown,
    percentPlannedStop,
    unplannedStopCount: acc.unplannedStopCount,
    plannedStopCount: acc.plannedStopCount,
    totalStopCount: acc.totalStopCount,
    mtbfMinutes,
    mttrMinutes,
    // Six Big Losses (minutes & % of planned time)
    sixBigLosses: {
      breakdownMinutes: acc.breakdownLossMin,
      breakdownPct: pctOfPlan(acc.breakdownLossMin),
      changeoverMinutes: acc.changeoverLossMin,
      changeoverPct: pctOfPlan(acc.changeoverLossMin),
      plannedStopMinutes: acc.plannedStopLossMin,
      plannedStopPct: pctOfPlan(acc.plannedStopLossMin),
      smallStopMinutes: acc.smallStopLossMin,
      smallStopPct: pctOfPlan(acc.smallStopLossMin),
      speedLossMinutes: acc.speedLossMin,
      speedLossPct: pctOfPlan(acc.speedLossMin),
      rejectLossMinutes: acc.rejectLossMin,
      rejectLossPct: pctOfPlan(acc.rejectLossMin),
    },
    // TEEP & Hidden Factory
    teep,
    utilization,
    scheduleLossPct: utilization !== null ? Math.max(0, 1 - utilization) : null,
    productionLossPct: utilization !== null && oee !== null ? Math.max(0, utilization * (1 - oee)) : null,
    fullyProductiveMinutes,
    scheduleLostMinutes,
    oeeLostMinutes,
    hiddenFactoryMinutes,
    // Targets
    goalCount,
    actualCount,
    goodCountLeft,
    efficiency,
    percentVariance,
    countVariance,
    percentDone,
  };
}

function buildRichAnalytics({ scopeBranchId = null, endDate, daysParam = 7, customStartDate = null, filterAssetId = null, filterGroup = null }) {
  const now = Date.now();
  const range = resolveDateRange(endDate, daysParam, customStartDate);
  const { startDate, days, prevStartDate, prevEndDate } = range;

  const allBranches = db.prepare("SELECT id, name FROM branches ORDER BY CASE WHEN id = 'main' THEN 0 WHEN id = 'trial' THEN 1 ELSE 2 END, name").all();
  const branchMap = new Map(allBranches.map((b) => [b.id, b.name]));

  const baseEquipment = scopeBranchId ? assetsForBranch(scopeBranchId) : assets;
  const scopedEquipment = baseEquipment.filter((asset) => {
    if (filterAssetId && asset.id !== filterAssetId) return false;
    if (filterGroup && filterGroup !== 'all' && asset.group !== filterGroup) return false;
    return true;
  });
  const scopedIds = scopedEquipment.map((asset) => asset.id);
  const scopedSet = new Set(scopedIds);

  // Batch fetch entries & inputs across [prevStartDate, endDate] + active open timers
  const rawEntries = scopeBranchId
    ? db.prepare('SELECT * FROM entries WHERE branch_id = ? AND ((work_date >= ? AND work_date <= ?) OR end_ms IS NULL) ORDER BY start_ms, id')
      .all(scopeBranchId, prevStartDate, endDate)
    : db.prepare('SELECT * FROM entries WHERE ((work_date >= ? AND work_date <= ?) OR end_ms IS NULL) ORDER BY start_ms, id')
      .all(prevStartDate, endDate);

  const rawInputs = scopeBranchId
    ? db.prepare('SELECT asset, work_date, values_json FROM inputs WHERE branch_id = ? AND work_date >= ? AND work_date <= ?')
      .all(scopeBranchId, prevStartDate, endDate)
    : db.prepare('SELECT asset, work_date, values_json FROM inputs WHERE work_date >= ? AND work_date <= ?')
      .all(prevStartDate, endDate);

  const entriesByAssetDate = new Map();
  const openTimerByAsset = new Map();
  for (const row of rawEntries) {
    if (!scopedSet.has(row.asset)) continue;
    if (row.end_ms === null) openTimerByAsset.set(row.asset, row);
    const key = `${row.asset}|${row.work_date}`;
    let bucket = entriesByAssetDate.get(key);
    if (!bucket) { bucket = []; entriesByAssetDate.set(key, bucket); }
    bucket.push(row);
  }

  const inputsByAssetDate = new Map();
  for (const row of rawInputs) {
    if (!scopedSet.has(row.asset)) continue;
    try { inputsByAssetDate.set(`${row.asset}|${row.work_date}`, JSON.parse(row.values_json)); } catch { /* ignore */ }
  }

  // Helper to list calendar dates in [from, to]
  const dateList = (from, count) => {
    const out = [];
    for (let i = 0; i < count; i++) out.push(shiftDate(from, i));
    return out;
  };
  const currentDates = dateList(startDate, days);
  const prevDates = dateList(prevStartDate, days);

  // 1. Current & Previous period summaries + daily series + per-machine range accumulators + pivot rows
  const currentAcc = emptyMetricsAccumulator();
  const prevAcc = emptyMetricsAccumulator();
  const machineRangeAcc = new Map(scopedEquipment.map((a) => [a.id, emptyMetricsAccumulator()]));
  const series = [];
  const pivotDaily = [];

  for (const d of currentDates) {
    const dayAcc = emptyMetricsAccumulator();
    const dow = dayOfWeekLabel(d);
    for (const asset of scopedEquipment) {
      const key = `${asset.id}|${d}`;
      const entries = entriesByAssetDate.get(key) ?? [];
      const saved = inputsByAssetDate.get(key) ?? null;
      const stats = accumulateMachineDay(dayAcc, asset, entries, saved, now);
      accumulateMachineDay(currentAcc, asset, entries, saved, now);
      accumulateMachineDay(machineRangeAcc.get(asset.id), asset, entries, saved, now);

      const runs = Array.isArray(saved?.productRuns) ? saved.productRuns : [];
      const primaryProduct = runs.find((r) => r.product?.trim())?.product?.trim() || 'Unspecified';
      const primaryBrand = runs.find((r) => r.brand?.trim())?.brand?.trim() || '—';
      if (stats.hasInputs || stats.hasTime) {
        pivotDaily.push({
          branchId: asset.branchId,
          branchName: branchMap.get(asset.branchId) ?? asset.branchId,
          group: asset.group,
          assetId: asset.id,
          assetCode: asset.code || asset.id,
          assetName: asset.name,
          date: d,
          dayOfWeek: dow,
          product: primaryProduct,
          brand: primaryBrand,
          plannedMinutes: stats.plannedMinutes ?? 0,
          allTimeMinutes: Math.max(1440, stats.plannedMinutes ?? 0),
          runMinutes: stats.run ?? 0,
          plannedDowntime: stats.plannedDowntime,
          unplannedDowntime: stats.unplannedDowntime,
          downtime: stats.downtime,
          idealTimeMinutes: stats.hasPerfOutput && stats.idealTimeMinutes !== null ? stats.idealTimeMinutes : 0,
          perfRun: stats.hasPerfOutput && stats.run > 0 && stats.idealTimeMinutes !== null ? stats.run : 0,
          hasPerf: Boolean(stats.hasPerfOutput && stats.run > 0 && stats.idealTimeMinutes !== null),
          total: stats.total ?? 0,
          good: stats.good ?? (stats.total !== null ? Math.max(0, stats.total - (stats.rejected ?? 0)) : 0),
          rejected: stats.rejected ?? 0,
          qualTotal: stats.total !== null && stats.good !== null ? stats.total : 0,
          qualGood: stats.total !== null && stats.good !== null ? stats.good : 0,
          target: stats.plannedQuantity ?? 0,
        });
      }
    }
    const fin = finalizeMetrics(dayAcc);
    series.push({
      date: d,
      dayOfWeek: dow,
      plannedMinutes: fin.plannedMinutes,
      runMinutes: fin.runMinutes,
      plannedDowntime: fin.plannedStopMinutes,
      unplannedDowntime: fin.downMinutes,
      downtime: fin.downtimeMinutes,
      availability: fin.availability,
      performance: fin.performance,
      quality: fin.quality,
      oee: fin.oee,
      teep: fin.teep,
      utilization: fin.utilization,
      hiddenFactoryMinutes: fin.hiddenFactoryMinutes,
      scheduleLostMinutes: fin.scheduleLostMinutes,
      oeeLostMinutes: fin.oeeLostMinutes,
      produced: fin.inCount,
      good: fin.goodCount,
      rejected: fin.rejectCount,
      target: fin.goalCount,
      efficiency: fin.efficiency,
      inSpeedPph: fin.inSpeedPph,
      goodSpeedPph: fin.goodSpeedPph,
      cycleLostMinutes: fin.cycleLostMinutes,
      mtbfMinutes: fin.mtbfMinutes,
      mttrMinutes: fin.mttrMinutes,
      breakdownMinutes: fin.sixBigLosses.breakdownMinutes,
      changeoverMinutes: fin.sixBigLosses.changeoverMinutes,
      plannedStopLossMinutes: fin.sixBigLosses.plannedStopMinutes,
      smallStopMinutes: fin.sixBigLosses.smallStopMinutes,
      speedLossMinutes: fin.sixBigLosses.speedLossMinutes,
      rejectLossMinutes: fin.sixBigLosses.rejectLossMinutes,
    });
  }

  for (const d of prevDates) {
    for (const asset of scopedEquipment) {
      const key = `${asset.id}|${d}`;
      accumulateMachineDay(prevAcc, asset, entriesByAssetDate.get(key) ?? [], inputsByAssetDate.get(key) ?? null, now);
    }
  }

  const summary = finalizeMetrics(currentAcc);
  const previousSummary = finalizeMetrics(prevAcc);

  // 2. Hourly breakdown on endDate (for H granularity & Pivot Table by Hour)
  const dayStartMs = Number.isFinite(plant.parse(`${endDate}T00:00:00`))
    ? plant.parse(`${endDate}T00:00:00`)
    : Date.parse(`${endDate}T00:00:00Z`);
  const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    runMinutes: 0,
    downMinutes: 0,
    changeoverMinutes: 0,
    plannedMinutes: 0,
    downtimeMinutes: 0,
    stopCount: 0,
  }));
  const pivotHourly = [];

  for (const asset of scopedEquipment) {
    const entries = entriesByAssetDate.get(`${asset.id}|${endDate}`) ?? [];
    if (!entries.length) continue;
    const perHour = new Map();
    for (const e of entries) {
      const eStart = e.start_ms;
      const eEnd = e.end_ms ?? now;
      if (eEnd <= eStart) continue;
      const cls = classifyEntry(e.activity, Boolean(e.inside));
      const startHour = Math.max(0, Math.min(23, Math.floor((eStart - dayStartMs) / 3_600_000)));
      const endHour = Math.max(0, Math.min(23, Math.floor((eEnd - 1 - dayStartMs) / 3_600_000)));
      for (let h = startHour; h <= endHour; h++) {
        const bStart = dayStartMs + h * 3_600_000;
        const bEnd = bStart + 3_600_000;
        const overlapMin = Math.max(0, Math.min(eEnd, bEnd) - Math.max(eStart, bStart)) / 60_000;
        if (overlapMin <= 0) continue;
        const hb = hourlyBuckets[h];
        let mh = perHour.get(h);
        if (!mh) {
          mh = {
            branchId: asset.branchId,
            branchName: branchMap.get(asset.branchId) ?? asset.branchId,
            group: asset.group,
            assetId: asset.id,
            assetCode: asset.code || asset.id,
            assetName: asset.name,
            hour: h,
            hourLabel: `Hour ${h + 1} (${String(h).padStart(2, '0')}:00)`,
            runMinutes: 0,
            downMinutes: 0,
            changeoverMinutes: 0,
            plannedMinutes: 0,
            downtimeMinutes: 0,
            stopCount: 0,
          };
          perHour.set(h, mh);
        }
        if (cls.state === 'running') {
          hb.runMinutes += overlapMin;
          mh.runMinutes += overlapMin;
        } else {
          hb.downtimeMinutes += overlapMin;
          mh.downtimeMinutes += overlapMin;
          if (cls.state === 'changeover') { hb.changeoverMinutes += overlapMin; mh.changeoverMinutes += overlapMin; }
          else if (cls.state === 'planned') { hb.plannedMinutes += overlapMin; mh.plannedMinutes += overlapMin; }
          else { hb.downMinutes += overlapMin; mh.downMinutes += overlapMin; }
          if (h === startHour) { hb.stopCount++; mh.stopCount++; }
        }
      }
    }
    for (const mh of perHour.values()) pivotHourly.push(mh);
  }

  const hourlySeries = hourlyBuckets.map((hb) => {
    const logged = hb.runMinutes + hb.downtimeMinutes;
    return {
      ...hb,
      loggedMinutes: logged,
      availability: logged > 0 ? hb.runMinutes / logged : null,
    };
  });

  // 3. Synchronized Multi-Line Timeline on endDate
  let minStart = Infinity;
  let maxEnd = 0;
  const timelineRows = scopedEquipment.map((asset) => {
    const dayEntries = [...(entriesByAssetDate.get(`${asset.id}|${endDate}`) ?? [])];
    const open = openTimerByAsset.get(asset.id);
    if (open && open.work_date !== endDate && endDate === plant.date(now)) {
      dayEntries.push(open);
    }
    dayEntries.sort((a, b) => a.start_ms - b.start_ms);

    const saved = inputsByAssetDate.get(`${asset.id}|${endDate}`) ?? null;
    const runs = Array.isArray(saved?.productRuns) ? saved.productRuns : [];
    const activePart = runs.map((r) => [r.product, r.brand, r.packSize].filter(Boolean).join(' · ')).filter(Boolean).join(', ') || '';

    const segments = dayEntries.map((e) => {
      const segEnd = e.end_ms ?? now;
      if (e.start_ms < minStart) minStart = e.start_ms;
      if (segEnd > maxEnd) maxEnd = segEnd;
      const cls = classifyEntry(e.activity, Boolean(e.inside));
      return {
        id: e.id,
        type: e.activity,
        label: activities[e.activity]?.label ?? e.activity,
        shortLabel: activities[e.activity]?.shortLabel ?? e.activity,
        state: cls.state,
        phase: cls.phase,
        inside: Boolean(e.inside),
        start: e.start_ms,
        end: e.end_ms,
        active: e.end_ms === null,
        durationMs: Math.max(0, segEnd - e.start_ms),
        notes: e.notes || '',
        hasNote: Boolean(e.notes && e.notes.trim()),
        startedBy: e.started_by || null,
        stoppedBy: e.stopped_by || null,
      };
    });

    const openCls = open ? classifyEntry(open.activity, Boolean(open.inside)) : null;
    return {
      assetId: asset.id,
      code: asset.code || asset.id,
      name: asset.name,
      group: asset.group,
      branchId: asset.branchId,
      branchName: branchMap.get(asset.branchId) ?? asset.branchId,
      activePart,
      currentState: openCls ? openCls.state : 'idle',
      currentStateLabel: openCls ? openCls.stateLabel : 'Idle',
      currentReason: open
        ? (open.initial_activity === 'pending' ? 'Missing Reason' : (open.activity === 'production' ? 'Running Normally' : (activities[open.activity]?.label ?? open.activity)))
        : 'Idle',
      segments,
    };
  });

  // Align timeline window cleanly to hour boundaries with at least 8h shift span when entries exist
  let windowStartMs = dayStartMs + 7 * 3_600_000;
  let windowEndMs = dayStartMs + 15 * 3_600_000;
  if (Number.isFinite(minStart) && maxEnd > minStart) {
    const startOffsetHours = Math.floor((minStart - dayStartMs) / 3_600_000);
    windowStartMs = dayStartMs + startOffsetHours * 3_600_000;
    const endOffsetHours = Math.ceil((maxEnd - dayStartMs) / 3_600_000);
    windowEndMs = Math.max(windowStartMs + 8 * 3_600_000, dayStartMs + Math.max(startOffsetHours + 1, endOffsetHours) * 3_600_000);
  }

  // 4. Ranked Top Losses & Changeover Overview (current vs previous period)
  const assetById = new Map(scopedEquipment.map((a) => [a.id, a]));
  const curLosses = new Map();
  const prevLosses = new Map();
  const pivotLosses = [];
  let totalCurrentLossMin = 0;

  for (const row of rawEntries) {
    if (!scopedSet.has(row.asset) || row.activity === 'production') continue;
    const durMin = Math.max(0, (row.end_ms ?? now) - row.start_ms) / 60_000;
    if (durMin <= 0) continue;
    const asset = assetById.get(row.asset);
    if (!asset) continue;
    const cls = classifyEntry(row.activity, Boolean(row.inside));
    const key = `${row.asset}|${row.activity}`;
    if (row.work_date >= startDate && row.work_date <= endDate) {
      totalCurrentLossMin += durMin;
      const item = curLosses.get(key) ?? {
        assetId: asset.id,
        assetCode: asset.code || asset.id,
        assetName: asset.name,
        group: asset.group,
        branchId: asset.branchId,
        branchName: branchMap.get(asset.branchId) ?? asset.branchId,
        activity: row.activity,
        label: activities[row.activity]?.label ?? row.activity,
        shortLabel: activities[row.activity]?.shortLabel ?? row.activity,
        state: cls.state,
        phase: cls.phase,
        minutes: 0,
        plannedMinutes: 0,
        unplannedMinutes: 0,
        occurrences: 0,
        sampleNote: '',
      };
      item.minutes += durMin;
      if (row.inside) item.plannedMinutes += durMin;
      else item.unplannedMinutes += durMin;
      item.occurrences++;
      if (!item.sampleNote && row.notes?.trim()) item.sampleNote = row.notes.trim();
      curLosses.set(key, item);

      pivotLosses.push({
        branchId: asset.branchId,
        branchName: branchMap.get(asset.branchId) ?? asset.branchId,
        group: asset.group,
        assetId: asset.id,
        assetCode: asset.code || asset.id,
        assetName: asset.name,
        date: row.work_date,
        dayOfWeek: dayOfWeekLabel(row.work_date),
        activity: row.activity,
        label: activities[row.activity]?.label ?? row.activity,
        phase: cls.phase,
        minutes: durMin,
        count: 1,
      });
    } else if (row.work_date >= prevStartDate && row.work_date <= prevEndDate) {
      prevLosses.set(key, (prevLosses.get(key) ?? 0) + durMin);
    }
  }

  const topLosses = [...curLosses.values()]
    .sort((a, b) => b.minutes - a.minutes)
    .map((item, idx) => {
      const prevMinutes = prevLosses.get(`${item.assetId}|${item.activity}`) ?? 0;
      const trendPct = prevMinutes > 0 ? (item.minutes - prevMinutes) / prevMinutes : null;
      return {
        rank: idx + 1,
        ...item,
        lossShare: totalCurrentLossMin > 0 ? item.minutes / totalCurrentLossMin : 0,
        prevMinutes,
        trendPct,
      };
    });

  // 5. Hierarchical All Production Tree (Branch -> Group -> Machine, or Enterprise -> Branch -> Group -> Machine)
  const summarizeGroupRollup = (nodes) => {
    const states = [...new Set(nodes.map((n) => n.liveStateLabel).filter(Boolean))];
    const reasons = [...new Set(nodes.map((n) => n.liveReason).filter(Boolean))];
    const parts = [...new Set(nodes.map((n) => n.activePart).filter((p) => p && p !== '—'))];
    return {
      liveState: states.length === 1 ? nodes[0].liveState : 'multiple',
      liveStateLabel: states.length === 1 ? states[0] : (states.length > 1 ? `Multiple (${states.length})` : 'Idle'),
      liveReason: reasons.length === 1 ? reasons[0] : (reasons.length > 1 ? `Multiple (${reasons.length})` : 'Idle'),
      activePart: parts.length === 1 ? parts[0] : (parts.length > 1 ? `Multiple (${parts.length})` : '—'),
    };
  };

  const machineNodeFor = (asset) => {
    const fin = finalizeMetrics(machineRangeAcc.get(asset.id) ?? emptyMetricsAccumulator());
    const open = openTimerByAsset.get(asset.id);
    const openCls = open ? classifyEntry(open.activity, Boolean(open.inside)) : null;
    const endSaved = inputsByAssetDate.get(`${asset.id}|${endDate}`) ?? null;
    const runs = Array.isArray(endSaved?.productRuns) ? endSaved.productRuns : [];
    const partLabel = runs.map((r) => r.product?.trim()).filter(Boolean);
    const activePart = partLabel.length > 1 ? `Multiple (${new Set(partLabel).size})` : (partLabel[0] || '—');
    return {
      id: asset.id,
      code: asset.code || asset.id,
      type: 'machine',
      name: asset.name,
      group: asset.group,
      branchId: asset.branchId,
      unit: asset.unit,
      liveState: openCls ? openCls.state : 'idle',
      liveStateLabel: openCls ? openCls.stateLabel : 'Idle',
      liveReason: open
        ? (open.initial_activity === 'pending' ? 'Missing Reason' : (open.activity === 'production' ? 'Running Normally' : (activities[open.activity]?.label ?? open.activity)))
        : 'Idle',
      liveElapsedMs: open ? Math.max(0, now - open.start_ms) : 0,
      activePart,
      oee: fin.oee,
      availability: fin.availability,
      performance: fin.performance,
      quality: fin.quality,
      teep: fin.teep,
      utilization: fin.utilization,
      inCount: fin.inCount,
      goodCount: fin.goodCount,
      rejectCount: fin.rejectCount,
      target: fin.goalCount,
      runMinutes: fin.runMinutes,
      downMinutes: fin.downMinutes,
      plannedStopMinutes: fin.plannedStopMinutes,
      downtimeMinutes: fin.downtimeMinutes,
      plannedMinutes: fin.plannedMinutes,
      efficiency: fin.efficiency,
    };
  };

  const branchesInScope = scopeBranchId
    ? allBranches.filter((b) => b.id === scopeBranchId)
    : allBranches;

  const branchNodes = branchesInScope.map((b) => {
    const bAssets = scopedEquipment.filter((a) => a.branchId === b.id);
    const groupsMap = new Map();
    for (const a of bAssets) {
      if (!groupsMap.has(a.group)) groupsMap.set(a.group, []);
      groupsMap.get(a.group).push(a);
    }
    const groupNodes = [...groupsMap.entries()].map(([groupName, gAssets]) => {
      const mNodes = gAssets.map(machineNodeFor);
      const gAcc = emptyMetricsAccumulator();
      for (const a of gAssets) {
        for (const d of currentDates) {
          const key = `${a.id}|${d}`;
          accumulateMachineDay(gAcc, a, entriesByAssetDate.get(key) ?? [], inputsByAssetDate.get(key) ?? null, now);
        }
      }
      const fin = finalizeMetrics(gAcc);
      return {
        id: `${b.id}:${groupName}`,
        type: 'group',
        name: groupName,
        branchId: b.id,
        ...summarizeGroupRollup(mNodes),
        oee: fin.oee,
        availability: fin.availability,
        performance: fin.performance,
        quality: fin.quality,
        teep: fin.teep,
        utilization: fin.utilization,
        inCount: fin.inCount,
        goodCount: fin.goodCount,
        rejectCount: fin.rejectCount,
        target: fin.goalCount,
        runMinutes: fin.runMinutes,
        downMinutes: fin.downMinutes,
        plannedStopMinutes: fin.plannedStopMinutes,
        downtimeMinutes: fin.downtimeMinutes,
        plannedMinutes: fin.plannedMinutes,
        efficiency: fin.efficiency,
        children: mNodes,
      };
    });
    const bAcc = emptyMetricsAccumulator();
    for (const a of bAssets) {
      for (const d of currentDates) {
        const key = `${a.id}|${d}`;
        accumulateMachineDay(bAcc, a, entriesByAssetDate.get(key) ?? [], inputsByAssetDate.get(key) ?? null, now);
      }
    }
    const fin = finalizeMetrics(bAcc);
    const flatMachines = groupNodes.flatMap((g) => g.children);
    return {
      id: b.id,
      type: 'branch',
      name: b.name,
      ...summarizeGroupRollup(flatMachines),
      oee: fin.oee,
      availability: fin.availability,
      performance: fin.performance,
      quality: fin.quality,
      teep: fin.teep,
      utilization: fin.utilization,
      inCount: fin.inCount,
      goodCount: fin.goodCount,
      rejectCount: fin.rejectCount,
      target: fin.goalCount,
      runMinutes: fin.runMinutes,
      downMinutes: fin.downMinutes,
      plannedStopMinutes: fin.plannedStopMinutes,
      downtimeMinutes: fin.downtimeMinutes,
      plannedMinutes: fin.plannedMinutes,
      efficiency: fin.efficiency,
      children: groupNodes,
    };
  });

  const hierarchy = scopeBranchId
    ? (branchNodes[0] ?? null)
    : {
      id: 'enterprise',
      type: 'enterprise',
      name: 'All Plant Branches',
      ...summarizeGroupRollup(branchNodes.flatMap((b) => b.children.flatMap((g) => g.children))),
      oee: summary.oee,
      availability: summary.availability,
      performance: summary.performance,
      quality: summary.quality,
      teep: summary.teep,
      utilization: summary.utilization,
      inCount: summary.inCount,
      goodCount: summary.goodCount,
      rejectCount: summary.rejectCount,
      target: summary.goalCount,
      runMinutes: summary.runMinutes,
      downMinutes: summary.downMinutes,
      plannedStopMinutes: summary.plannedStopMinutes,
      downtimeMinutes: summary.downtimeMinutes,
      plannedMinutes: summary.plannedMinutes,
      efficiency: summary.efficiency,
      children: branchNodes,
    };

  const paretoDay = downtimeBreakdown(scopeBranchId, scopedIds, endDate, endDate, now);
  const paretoWindow = downtimeBreakdown(scopeBranchId, scopedIds, startDate, endDate, now);
  const todayAgg = aggregateAssetStats(baseEquipment, endDate, now, scopeBranchId);

  return {
    branch: scopeBranchId,
    date: endDate,
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    days,
    asset: filterAssetId ?? null,
    group: filterGroup ?? null,
    series,
    hourlySeries,
    summary,
    previousSummary,
    downtimeDay: paretoDay,
    downtimeWindow: paretoWindow,
    pareto: paretoWindow,
    topLosses,
    hierarchy,
    timeline: {
      date: endDate,
      windowStartMs,
      windowEndMs,
      now,
      rows: timelineRows,
    },
    pivotData: {
      daily: pivotDaily,
      hourly: pivotHourly,
      losses: pivotLosses,
    },
    fleet: {
      totalMachines: todayAgg.equipment,
      running: todayAgg.runningTimers,
      downtimeActivity: todayAgg.downtimeTimers,
      idle: todayAgg.idleMachines,
      withOee: todayAgg.withOee,
      plannedMinutes: todayAgg.plannedMinutes,
      runMinutes: todayAgg.runMinutes,
      downtimeMinutes: todayAgg.downtime,
      availability: todayAgg.availability,
      performance: todayAgg.performance,
      quality: todayAgg.quality,
      oee: todayAgg.oee,
      totals: todayAgg.totals,
    },
  };
}

function branchAnalytics(branch, endDate, daysCount, filterAssetId, { customStartDate = null, filterGroup = null } = {}) {
  return buildRichAnalytics({
    scopeBranchId: branch,
    endDate,
    daysParam: daysCount,
    customStartDate,
    filterAssetId,
    filterGroup,
  });
}

function rootAnalytics(endDate, daysCount, { customStartDate = null, filterBranch = null, filterGroup = null } = {}) {
  const scopeBranch = filterBranch ? branchId(filterBranch) : null;
  if (scopeBranch && !branchExists(scopeBranch)) fail(404, 'This branch was not found.');
  return buildRichAnalytics({
    scopeBranchId: scopeBranch,
    endDate,
    daysParam: daysCount,
    customStartDate,
    filterGroup,
  });
}

function rootTrends(endDate, daysCount) {
  const now = Date.now();
  const allBranches = db.prepare('SELECT id, name FROM branches ORDER BY name').all();
  const series = [];
  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = shiftDate(endDate, -offset);
    const allAgg = aggregateAssetStats(assets, d, now);
    const byBranch = {};
    for (const b of allBranches) {
      const bAgg = aggregateAssetStats(assetsForBranch(b.id), d, now, b.id);
      byBranch[b.id] = bAgg.oee;
    }
    series.push({
      date: d,
      oee: allAgg.oee,
      availability: allAgg.availability,
      performance: allAgg.performance,
      quality: allAgg.quality,
      downtime: allAgg.downtime,
      branches: byBranch,
    });
  }
  const todayPlant = aggregateAssetStats(assets, endDate, now);
  return {
    date: endDate,
    days: daysCount,
    plant: {
      branches: allBranches.length,
      machines: todayPlant.equipment,
      activeTimers: todayPlant.activeTimers,
      runningTimers: todayPlant.runningTimers,
      downtimeTimers: todayPlant.downtimeTimers,
      availability: todayPlant.availability,
      performance: todayPlant.performance,
      quality: todayPlant.quality,
      oee: todayPlant.oee,
      totals: todayPlant.totals,
    },
    series,
  };
}

function requestBranchDeletion(id) {
  if (id === 'main') fail(409, 'The main branch cannot be deleted.');
  const changed = db.prepare('UPDATE branches SET delete_requested = 1, delete_approved = 0 WHERE id = ?').run(id);
  if (!changed.changes) fail(404, 'This branch was not found.');
}
function approveBranchDeletion(user) {
  const id = branchFor(user);
  if (!id) fail(403, 'Only the branch sub-administrator can approve branch deletion.');
  const changed = db.prepare('UPDATE branches SET delete_approved = 1 WHERE id = ? AND delete_requested = 1').run(id);
  if (!changed.changes) fail(409, 'The main administrator has not requested deletion of this branch.');
}
function deleteBranch(id) {
  if (id === 'main') fail(409, 'The main branch cannot be deleted.');
  transaction(() => {
    const branch = db.prepare('SELECT delete_approved FROM branches WHERE id = ?').get(id);
    if (!branch) fail(404, 'This branch was not found.');
    if (!branch.delete_approved) fail(409, 'This branch must be approved by its sub-administrator before deletion.');
    db.prepare('DELETE FROM entries WHERE branch_id = ?').run(id);
    db.prepare('DELETE FROM inputs WHERE branch_id = ?').run(id);
    db.prepare('DELETE FROM branch_options WHERE branch_id = ?').run(id);
    db.prepare('DELETE FROM equipment WHERE branch_id = ?').run(id);
    db.prepare('DELETE FROM sessions WHERE username IN (SELECT username FROM users WHERE branch_id = ?)').run(id);
    db.prepare('DELETE FROM users WHERE branch_id = ?').run(id);
    db.prepare('DELETE FROM branches WHERE id = ?').run(id);
    refreshEquipment();
  });
}

function validUsername(value) {
  const username = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)) fail(400, 'Use 3–32 letters, numbers, underscores, or hyphens for the username.');
  return username;
}

function validPassword(value) {
  if (typeof value !== 'string' || value.length < 10 || value.length > 128 || !value.trim()) {
    fail(400, 'Use a password with 10–128 characters.');
  }
  return value;
}

async function passwordRecord(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(validPassword(password), salt, 64);
  return { salt, hash: hash.toString('hex') };
}

function userView(user) {
  return {
    username: user.username,
    displayName: user.displayName ?? user.display_name,
    role: user.role,
    assetIds: Array.isArray(user.assetIds) ? user.assetIds : JSON.parse(user.asset_ids),
    enabled: Boolean(user.enabled),
    hasPassword: user.hasPassword ?? Boolean(user.password_hash),
    branchId: branchFor(user),
  };
}

function seedTrialBranchSampleData(mappedIds) {
  const now = Date.now();
  const today = plant.date(now);
  for (const brand of defaultStarterBrands) recordBranchOption('trial', 'brand', brand);
  const specs = [
    { id: mappedIds.get('TR-01'), runName: 'Day Shift Extrusion', product: 'Fusilli', brand: '', packSize: '', plannedMin: 480, idealSec: 1.1, target: 22000, baseTotal: 20400, baseRej: 260 },
    { id: mappedIds.get('TR-02'), runName: 'Day Shift Packing', product: 'Elbow Macaroni', brand: 'Joyful', packSize: '400g', plannedMin: 480, idealSec: 1.25, target: 19500, baseTotal: 18100, baseRej: 190 },
    { id: mappedIds.get('TR-03'), runName: 'Day Shift Packing', product: 'Spaghetti', brand: 'Roza', packSize: '200g', plannedMin: 480, idealSec: 1.0, target: 23000, baseTotal: 21400, baseRej: 165 },
  ];
  const primaryStops = [
    { type: 'changeover', inside: true, min: 18, notes: 'Die & format changeover' },
    { type: 'repair', inside: false, min: 16, notes: 'Drive sensor realignment' },
    { type: 'setup', inside: true, min: 14, notes: 'Shift line calibration' },
    { type: 'maintenance', inside: true, min: 15, notes: 'Scheduled lubrication check' },
    { type: 'heating', inside: true, min: 12, notes: 'Barrel zone warm-up' },
    { type: 'other', inside: false, min: 11, notes: 'Film roll & hopper wait' },
  ];
  const secondaryStops = [
    { type: 'repair', inside: false, min: 3.5, notes: 'Minor conveyor jam clear' },
    { type: 'changeover', inside: true, min: 11, notes: 'Material batch change' },
    { type: 'other', inside: false, min: 4, notes: 'Checkweigher reset' },
    { type: 'stabilization', inside: true, min: 9, notes: 'Thermal stabilization hold' },
    { type: 'repair', inside: false, min: 13, notes: 'Seal bar replacement' },
    { type: 'setup', inside: true, min: 8, notes: 'Date-coder alignment' },
  ];

  const todayMidnight = plant.parse(`${today}T00:00:00`);
  for (let dOffset = 13; dOffset >= 0; dOffset--) {
    const date = shiftDate(today, -dOffset);
    const weekBoost = dOffset < 7 ? 0.025 : -0.02;
    const trendFactor = 0.90 + ((13 - dOffset) * 0.007) + weekBoost;
    const isToday = dOffset === 0;

    for (let idx = 0; idx < specs.length; idx++) {
      const m = specs[idx];
      if (!m.id) continue;
      const opUser = idx === 0 ? 'trial-op1' : 'trial-op2';
      const total = Math.round(m.baseTotal * Math.min(1.04, Math.max(0.84, trendFactor + ((idx % 2) ? 0.015 : -0.01))));
      const rejected = Math.round(m.baseRej * Math.max(0.65, 1.15 - (13 - dOffset) * 0.022));
      saveInputs('trial', m.id, date, {
        productRuns: [{
          id: `trial-run-${m.id}-${date}`,
          name: m.runName,
          product: m.product,
          brand: m.brand,
          packSize: m.packSize,
          plannedMinutes: m.plannedMin,
          idealCycleSeconds: m.idealSec,
          plannedQuantity: m.target,
          total,
          rejected,
        }],
      });

      const dt1 = primaryStops[(dOffset + idx * 2) % primaryStops.length];
      const dt2 = secondaryStops[(dOffset * 2 + idx) % secondaryStops.length];
      // Earlier week had slightly longer stops so period-over-period improvement trends show clearly
      const durScale = dOffset >= 7 ? 1.18 : (0.92 + ((dOffset + idx) % 3) * 0.06);
      const d1Min = Math.max(3, Math.round(dt1.min * durScale));
      const d2Min = Math.max(2.5, Number((dt2.min * durScale).toFixed(1)));

      const blocks = [
        { type: 'production', inside: 1, min: 85, notes: '' },
        { type: dt1.type, inside: Number(dt1.inside), min: d1Min, notes: dt1.notes },
        { type: 'production', inside: 1, min: 95, notes: '' },
        { type: dt2.type, inside: Number(dt2.inside), min: d2Min, notes: dt2.notes },
        { type: 'production', inside: 1, min: 80, notes: idx === 1 && isToday ? 'Steady packing speed verified' : '' },
      ];
      const totalBlockMs = blocks.reduce((s, b) => s + b.min * 60_000, 0);

      let cursor;
      let timeScale = 1;
      const latestEnd = now - 5 * 60_000;
      if (isToday) {
        const minTodayStart = Number.isFinite(todayMidnight) ? todayMidnight + 60_000 : (latestEnd - totalBlockMs);
        const availMs = latestEnd - minTodayStart;
        if (availMs >= totalBlockMs) {
          cursor = Math.round(latestEnd - totalBlockMs - idx * 8 * 60_000);
          if (cursor < minTodayStart) cursor = Math.round(minTodayStart);
        } else {
          cursor = Math.round(Math.max(minTodayStart, latestEnd - Math.max(20 * 60_000, availMs)));
          timeScale = Math.max(0.08, (latestEnd - cursor) / totalBlockMs);
        }
      } else {
        const pastAnchor = plant.parse(`${date}T07:00:00`);
        cursor = Math.round((Number.isFinite(pastAnchor) ? pastAnchor : Date.parse(`${date}T01:30:00Z`)) + idx * 6 * 60_000);
      }

      for (const blk of blocks) {
        const segMs = Math.max(60_000, Math.round(blk.min * 60_000 * timeScale));
        const endMs = Math.min(latestEnd, cursor + segMs);
        if (endMs > cursor + 15_000) {
          addEntry({
            branch: 'trial', asset: m.id, date,
            fields: { type: blk.type, inside: blk.inside, notes: blk.notes },
            start: cursor, end: endMs, startedBy: opUser, stoppedBy: opUser,
          });
          cursor = endMs;
        }
      }
    }
  }

  // Start one live active trial timer on TR-01 so both HQ Overview and Trial Sub-Branch show live telemetry immediately.
  const tr01 = mappedIds.get('TR-01');
  if (tr01) {
    addEntry({
      branch: 'trial', asset: tr01, date: today,
      fields: { type: 'production', inside: 1, notes: 'Live trial shift run' },
      start: now - 3 * 60_000, end: null, startedBy: 'trial-op1',
    });
  }
}

async function makeAdmin(password) {
  const adminCreds = await passwordRecord(password);
  const mainAdminCreds = await passwordRecord(password);
  const trialAdminCreds = await passwordRecord(password);
  const trialOp1Creds = await passwordRecord(password);
  const trialOp2Creds = await passwordRecord(password);
  return transaction(() => {
    if (db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) fail(409, 'An administrator account already exists. Sign in to continue.');
    // Main Administrator (HQ): Overview & Analysis only (cannot manage sub-branches directly).
    db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES ('admin', 'Main Administrator', 'admin', '[]', 1, ?, ?, NULL)")
      .run(adminCreds.salt, adminCreds.hash);
    // Main Branch Sub-Administrator: manages Main branch operations, machines, and operators.
    db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES ('main-admin', 'Main Branch Administrator', 'admin', '[]', 1, ?, ?, 'main')")
      .run(mainAdminCreds.salt, mainAdminCreds.hash);

    const defaults = [
      ['pasta', 'Pasta operator', ['M-01']], ['spaghetti', 'Spaghetti production operator', ['M-02']],
      ['packaging1', 'Line 1 packaging operator', ['M-03']], ['packaging2', 'Line 2 packaging operator', ['M-04']],
      ['spaghetti-pack', 'Spaghetti packaging operator', ['M-05']],
    ];
    const insertOp = db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES (?, ?, 'operator', ?, ?, ?, ?, ?)");
    for (const [username, display, assigned] of defaults) insertOp.run(username, display, JSON.stringify(assigned), 0, null, null, 'main');

    // Provision a dedicated, ready-to-run Trial Branch for both HQ Admin (overview/analysis) and Sub-Branch (operations/timers).
    const now = Date.now();
    if (!db.prepare("SELECT 1 FROM branches WHERE id = 'trial'").get()) {
      db.prepare("INSERT INTO branches (id, name, created_at) VALUES ('trial', 'Trial Branch', ?)").run(now);
      const trialMachines = [
        { code: 'TR-01', name: 'Trial Extruder Line 1', group: 'Production', icon: 'machine', unit: 'units' },
        { code: 'TR-02', name: 'Trial Flow-Wrap Packer', group: 'Packaging', icon: 'box', unit: 'packs' },
        { code: 'TR-03', name: 'Trial Quality Sealer', group: 'Packaging', icon: 'box', unit: 'packs' },
      ];
      const insertTrialEq = db.prepare("INSERT INTO equipment (id, code, name, group_name, icon, unit, created_at, branch_id) VALUES (?, ?, ?, ?, ?, ?, ?, 'trial')");
      const mappedIds = new Map();
      for (const m of trialMachines) {
        const storageId = allocateEquipmentStorageId('trial', m.code);
        mappedIds.set(m.code, storageId);
        insertTrialEq.run(storageId, m.code, m.name, m.group, m.icon, m.unit, now);
      }
      db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES ('trial-admin', 'Trial Branch Administrator', 'admin', '[]', 1, ?, ?, 'trial')")
        .run(trialAdminCreds.salt, trialAdminCreds.hash);
      insertOp.run('trial-op1', 'Trial Extruder Operator', JSON.stringify([mappedIds.get('TR-01')]), 1, trialOp1Creds.salt, trialOp1Creds.hash, 'trial');
      insertOp.run('trial-op2', 'Trial Packaging Operator', JSON.stringify([mappedIds.get('TR-02'), mappedIds.get('TR-03')]), 1, trialOp2Creds.salt, trialOp2Creds.hash, 'trial');
      refreshEquipment();
      seedTrialBranchSampleData(mappedIds);
    }
  });
}

const failures = new Map();
function limitSignIn(req) {
  const now = Date.now();
  const key = req.socket.remoteAddress;
  const current = failures.get(key);
  if (current && current.until > now && current.count >= 12) fail(429, 'Too many sign-in attempts. Try again in a few minutes.');
  if (!current || current.until <= now) {
    for (const [address, attempt] of failures) if (attempt.until <= now) failures.delete(address);
    failures.set(key, { count: 1, until: now + 5 * 60 * 1000 });
  } else {
    current.count++;
  }
}

async function signIn(req, body) {
  limitSignIn(req);
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' && body.password.length <= 128 ? body.password : '';
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  const candidate = await derive(password, user?.salt ?? dummySalt, 64);
  const matching = timingSafeEqual(candidate, user?.password_hash ? Buffer.from(user.password_hash, 'hex') : Buffer.alloc(64));
  if (!matching || !user?.enabled) fail(401, 'Check your username and password or ask your administrator to enable this account.');
  const current = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!current?.enabled || user.password_hash !== current.password_hash) fail(401, 'This account changed. Sign in again with your current credentials.');
  failures.delete(req.socket.remoteAddress);
  return current;
}

function tokenDigest(token) { return createHash('sha256').update(token).digest('hex'); }

function session(req) {
  const token = (req.headers.cookie || '').split(';').map((piece) => piece.trim()).find((piece) => piece.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const digest = tokenDigest(token);
  const row = db.prepare('SELECT users.* FROM sessions JOIN users USING(username) WHERE digest = ? AND expires_at > ? AND enabled = 1').get(digest, Date.now());
  return row ? { digest, user: userView(row) } : null;
}

function sessionCookie(token, maxAge) {
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${certificate ? '; Secure' : ''}`;
}

function openSession(res, username, previous) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  transaction(() => {
    db.prepare('DELETE FROM sessions WHERE expires_at <= ? OR digest = ?').run(now, previous?.digest ?? '');
    db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(tokenDigest(token), username, now + sessionLength);
  });
  res.setHeader('Set-Cookie', sessionCookie(token, sessionLength / 1000));
}

function markSignature(auth, id, timestamp) {
  return createHmac('sha256', signingKey).update(`${auth.digest}:${id}:${timestamp}`).digest('hex');
}

function markedEnd(auth, id, mark) {
  const details = typeof mark === 'string' ? /^(\d{13})\.([a-f0-9]{64})$/.exec(mark) : null;
  if (details) {
    const timestamp = Number(details[1]);
    const age = Date.now() - timestamp;
    if (age >= 0 && age <= stopMarkLength && timingSafeEqual(Buffer.from(details[2], 'hex'), Buffer.from(markSignature(auth, id, timestamp), 'hex'))) return timestamp;
  }
  fail(409, 'The stop mark expired or changed. Close this form and press Stop timer again.');
}

function operatorInputView(values) {
  if (!values || typeof values !== 'object') return {};
  if (Array.isArray(values.productRuns)) {
    return {
      productRuns: values.productRuns.map((run) => ({
        id: run.id ?? '',
        name: run.name ?? '',
        product: run.product ?? '',
        brand: run.brand ?? '',
        packSize: run.packSize ?? '',
        plannedMinutes: run.plannedMinutes ?? null,
        plannedQuantity: run.plannedQuantity ?? null,
        total: run.total ?? null,
      })),
    };
  }
  return {
    plannedMinutes: values.plannedMinutes ?? null,
    plannedQuantity: values.plannedQuantity ?? null,
    total: values.total ?? null,
  };
}

function stateFor(user, date, activeBranch) {
  const root = isRootUser(user);
  if (root) {
    return {
      date, now: Date.now(), user: userView(user), root: true, activeBranch: null,
      branches: branchOverview(date), branch: null, assets: [], entries: [], inputs: {},
      options: { products: [], brands: [] },
    };
  }
  const admin = user.role === 'admin';
  const branchIdValue = activeBranch ?? branchFor(user);
  const branchAssets = assetsForBranch(branchIdValue);
  const branchAssetIds = new Set(branchAssets.map((asset) => asset.id));
  const entries = admin
    ? db.prepare('SELECT * FROM entries WHERE branch_id = ? AND (work_date = ? OR end_ms IS NULL) ORDER BY start_ms, id').all(branchIdValue, date)
      .filter((entry) => branchAssetIds.has(entry.asset))
    : db.prepare('SELECT * FROM entries WHERE branch_id = ? AND end_ms IS NULL ORDER BY start_ms, id').all(branchIdValue)
      .filter((entry) => user.assetIds.includes(entry.asset) && branchAssetIds.has(entry.asset));
  const inputs = admin
    ? db.prepare('SELECT * FROM inputs WHERE branch_id = ? AND work_date = ? ORDER BY asset').all(branchIdValue, date)
      .filter((row) => branchAssetIds.has(row.asset))
    : db.prepare('SELECT * FROM inputs WHERE branch_id = ? AND work_date = ? ORDER BY asset').all(branchIdValue, date)
      .filter((row) => user.assetIds.includes(row.asset) && branchAssetIds.has(row.asset));
  return {
    date,
    now: Date.now(),
    user: userView(user),
    root: false,
    activeBranch: branchIdValue,
    branches: [],
    branch: db.prepare('SELECT id, name, delete_requested AS deleteRequested, delete_approved AS deleteApproved FROM branches WHERE id = ?').get(branchIdValue),
    assets: admin ? branchAssets : branchAssets.filter((asset) => user.assetIds.includes(asset.id)),
    entries: entries.map((entry) => admin ? entryView(entry) : {
      id: entry.id, branchId: entry.branch_id, asset: entry.asset, date: entry.work_date, type: entry.activity, initialType: entry.initial_activity,
      inside: Boolean(entry.inside), start: entry.start_ms, end: entry.end_ms, notes: entry.notes,
      startedBy: entry.started_by, stoppedBy: entry.stopped_by, editedBy: entry.edited_by,
    }),
    inputs: Object.fromEntries(inputs.map((row) => {
      const parsed = JSON.parse(row.values_json);
      return [`${row.asset}/${row.work_date}`, admin ? parsed : operatorInputView(parsed)];
    })),
    options: admin ? branchOptionsFor(branchIdValue) : { products: [], brands: [] },
  };
}

async function saveUser(auth, body, activeBranch) {
  const username = validUsername(body.username);
  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (body.create === true && existing) fail(409, 'That username is already in use.');
  if (body.create !== true && !existing) fail(404, 'That account was not found.');
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  if (displayName.length < 1 || displayName.length > 60) fail(400, 'Enter a display name of up to 60 characters.');
  const branch = activeBranch;
  if (!branch) fail(403, 'Main administrator access is overview and analytics only. Sign in as a branch administrator to manage accounts.');
  if (existing && branchFor(existing) !== branch) fail(403, 'This account belongs to a different branch.');
  const admin = existing?.role === 'admin';
  const branchAssetIds = new Set(assetsForBranch(branch).map((item) => item.id));
  if (!admin && (!Array.isArray(body.assetIds) || body.assetIds.some((asset) => !branchAssetIds.has(asset)) || typeof body.enabled !== 'boolean')) {
    fail(400, 'Choose valid equipment assignments and an account status.');
  }
  const assigned = admin ? [] : [...new Set(body.assetIds)];
  const enabled = admin || body.enabled;
  const credentials = body.password ? await passwordRecord(body.password) : null;
  if (enabled && ((!admin && !assigned.length) || (!credentials && !existing?.password_hash))) {
    fail(400, admin ? 'An administrator account requires a password.' : 'An enabled operator needs a password and at least one equipment assignment.');
  }
  return transaction(() => {
    if (!db.prepare('SELECT 1 FROM sessions WHERE digest = ? AND expires_at > ?').get(auth.digest, Date.now())) fail(401, 'Sign in to continue.');
    const current = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (JSON.stringify(current) !== JSON.stringify(existing)) fail(409, 'This account changed. Reopen it and try again.');
    if (existing) {
      db.prepare('UPDATE users SET display_name = ?, asset_ids = ?, enabled = ?, salt = ?, password_hash = ? WHERE username = ?')
        .run(displayName, JSON.stringify(assigned), Number(enabled), credentials?.salt ?? existing.salt, credentials?.hash ?? existing.password_hash, username);
      if (credentials || !enabled) db.prepare('DELETE FROM sessions WHERE username = ? AND digest <> ?').run(username, auth.digest);
    } else {
      db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES (?, ?, 'operator', ?, ?, ?, ?, ?)")
        .run(username, displayName, JSON.stringify(assigned), Number(enabled), credentials?.salt ?? null, credentials?.hash ?? null, branch);
    }
    return userView(db.prepare('SELECT * FROM users WHERE username = ?').get(username));
  });
}

function deleteUser(value, activeBranch) {
  const username = validUsername(value);
  if (!activeBranch) fail(403, 'Main administrator access is overview and analytics only.');
  return transaction(() => {
    const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!existing) fail(404, 'That operator account was not found.');
    if (branchFor(existing) !== activeBranch) fail(403, 'This account belongs to a different branch.');
    if (existing.role !== 'operator') fail(409, 'Administrator accounts cannot be deleted.');
    db.prepare('DELETE FROM sessions WHERE username = ?').run(username);
    db.prepare("DELETE FROM users WHERE username = ? AND branch_id = ? AND role = 'operator'").run(username, activeBranch);
    return { username };
  });
}

// Creating a new branch requires explicit machine info and operator info (no default cloning).
async function createBranch(body) {
  const id = branchId(body.id);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const username = validUsername(body.username);
  if (!name || name.length > 80) fail(400, 'Enter a branch name of up to 80 characters.');
  if (db.prepare('SELECT 1 FROM branches WHERE id = ?').get(id)) fail(409, 'That branch ID is already in use.');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) fail(409, 'That sub-admin username is already in use.');

  if (!Array.isArray(body.machines) || body.machines.length < 1 || body.machines.length > 50) {
    fail(400, 'Add at least 1 machine (up to 50) for the new branch.');
  }
  const seenMachineCodes = new Set();
  const parsedMachines = body.machines.map((raw, idx) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(400, `Machine ${idx + 1} is invalid.`);
    const fields = equipmentFields(raw);
    if (seenMachineCodes.has(fields.code)) fail(400, `Duplicate machine ID "${fields.code}" in machine list.`);
    seenMachineCodes.add(fields.code);
    return fields;
  });

  if (!Array.isArray(body.operators) || body.operators.length < 1 || body.operators.length > 50) {
    fail(400, 'Add at least 1 operator (up to 50) for the new branch.');
  }
  const seenUsernames = new Set([username]);
  const parsedOperators = [];
  for (let idx = 0; idx < body.operators.length; idx++) {
    const raw = body.operators[idx];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(400, `Operator ${idx + 1} is invalid.`);
    const opUsername = validUsername(raw.username);
    if (seenUsernames.has(opUsername)) fail(400, `Username "${opUsername}" is duplicated in this branch setup.`);
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(opUsername)) {
      fail(409, `Operator username "${opUsername}" is already in use.`);
    }
    seenUsernames.add(opUsername);
    const displayName = typeof raw.displayName === 'string' ? raw.displayName.trim() : '';
    if (displayName.length < 1 || displayName.length > 60) fail(400, `Enter a display name for operator ${idx + 1} (up to 60 characters).`);
    const enabled = raw.enabled !== false;
    const rawCodes = Array.isArray(raw.machineCodes) ? raw.machineCodes : [];
    const assignedCodes = [...new Set(rawCodes.map((c) => validEquipmentId(c)))];
    if (assignedCodes.some((c) => !seenMachineCodes.has(c))) {
      fail(400, `Operator "${opUsername}" references an unknown machine.`);
    }
    if (enabled && !assignedCodes.length) {
      fail(400, `Assign at least one machine to operator "${opUsername}".`);
    }
    const creds = raw.password ? await passwordRecord(raw.password) : null;
    if (enabled && !creds) fail(400, `Enter a password (10–128 characters) for enabled operator "${opUsername}".`);
    parsedOperators.push({ username: opUsername, displayName, enabled, assignedCodes, creds });
  }

  const subAdminCreds = await passwordRecord(body.password);

  return transaction(() => {
    const now = Date.now();
    if (db.prepare('SELECT 1 FROM branches WHERE id = ?').get(id)) fail(409, 'That branch ID is already in use.');
    for (const u of seenUsernames) {
      if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(u)) fail(409, `Username "${u}" is already in use.`);
    }
    db.prepare('INSERT INTO branches (id, name, created_at) VALUES (?, ?, ?)').run(id, name, now);
    const insertEquipment = db.prepare('INSERT INTO equipment (id, code, name, group_name, icon, unit, created_at, branch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const codeToStorageId = new Map();
    const createdMachines = [];
    for (const m of parsedMachines) {
      const storageId = allocateEquipmentStorageId(id, m.code);
      codeToStorageId.set(m.code, storageId);
      insertEquipment.run(storageId, m.code, m.name, m.group, m.icon, m.unit, now, id);
      createdMachines.push({ id: storageId, ...m, branchId: id });
    }
    db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES (?, ?, 'admin', '[]', 1, ?, ?, ?)")
      .run(username, `${name} administrator`, subAdminCreds.salt, subAdminCreds.hash, id);
    const insertOp = db.prepare("INSERT INTO users (username, display_name, role, asset_ids, enabled, salt, password_hash, branch_id) VALUES (?, ?, 'operator', ?, ?, ?, ?, ?)");
    for (const op of parsedOperators) {
      const mappedAssets = op.assignedCodes.map((c) => codeToStorageId.get(c));
      insertOp.run(op.username, op.displayName, JSON.stringify(mappedAssets), Number(op.enabled), op.creds?.salt ?? null, op.creds?.hash ?? null, id);
    }
    refreshEquipment();
    return { id, name, username, machines: createdMachines, operatorsCount: parsedOperators.length };
  });
}

function importLegacy(body, user, activeBranch) {
  if (body.version !== 1 || !Array.isArray(body.entries) || !body.inputs || typeof body.inputs !== 'object' || Array.isArray(body.inputs)) {
    fail(400, 'Select a backup from the previous browser-only OEE Monitor.');
  }
  return transaction(() => {
    const result = { entries: 0, inputs: 0, skipped: 0 };
    for (const row of body.entries) {
      if (!row || typeof row !== 'object') fail(400, 'A time entry in the backup is invalid.');
      const id = validId(row.id);
      const asset = authorizedAsset(user, row.asset, activeBranch);
      const date = validWorkDate(row.date);
      const fields = activityFields(row);
      interval(row.start, row.end, true);
      if (db.prepare('SELECT 1 FROM entries WHERE id = ?').get(id)) { result.skipped++; continue; }
      ensureFree(activeBranch, asset, row.start, row.end);
      addEntry({ id, branch: activeBranch, asset, date, fields, start: row.start, end: row.end, editedBy: user.username });
      result.entries++;
    }
    for (const [key, raw] of Object.entries(body.inputs)) {
      const [asset, date, ...extra] = key.split('/');
      if (extra.length) fail(400, 'A production input in the backup is invalid.');
      authorizedAsset(user, asset, activeBranch);
      validWorkDate(date);
      const values = validInputs(raw);
      if (db.prepare('SELECT 1 FROM inputs WHERE branch_id = ? AND asset = ? AND work_date = ?').get(activeBranch, asset, date)) { result.skipped++; continue; }
      saveInputs(activeBranch, asset, date, values);
      result.inputs++;
    }
    return result;
  });
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

async function readBody(req, maxBytes = 65_536) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') fail(415, 'Send the request as JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= maxBytes) chunks.push(chunk);
  }
  if (size > maxBytes) fail(413, 'This request is too large.');
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail(400, 'The request could not be read.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'The request could not be read.');
  return body;
}

async function handle(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', contentPolicy);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    let origin;
    try { origin = new URL(`${protocol}://${req.headers.host}`); } catch { fail(400, 'Use the OEE Monitor address shown in the launcher.'); }
    if (!isAllowedHost(origin.hostname)) fail(403, 'Use the OEE Monitor address shown in the launcher.');
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) fail(400, 'Use the OEE Monitor address shown in the launcher.');
    const url = new URL(req.url, origin);
    const route = url.pathname;
    if (req.method === 'GET' && staticCache.has(route)) {
      const asset = staticCache.get(route);
      res.writeHead(200, { 'Content-Type': asset.type });
      res.end(asset.body);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'POST') fail(405, 'This action is not available.');
    if (req.method === 'POST' && (req.headers.origin !== origin.origin || req.headers['x-oee-request'] !== '1')) {
      fail(403, 'Open OEE Monitor directly in your browser and try again.');
    }
    let auth = session(req);
    if (route === '/api/session' && req.method === 'GET') {
      const configured = Boolean(db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get());
      return json(res, 200, {
        configured,
        canSetUp: !configured && loopbacks.includes(req.socket.remoteAddress),
        timeZone,
        now: Date.now(),
        user: auth?.user ?? null,
      });
    }
    if (route === '/api/setup' && req.method === 'POST') {
      if (!loopbacks.includes(req.socket.remoteAddress)) fail(403, 'Set up the administrator on the computer running OEE Monitor.');
      if (db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) fail(409, 'An administrator account already exists. Sign in to continue.');
      const body = await readBody(req);
      await makeAdmin(body.password);
      openSession(res, 'admin');
      return json(res, 200, { ok: true });
    }
    if (route === '/api/login' && req.method === 'POST') {
      const user = await signIn(req, await readBody(req));
      openSession(res, user.username, auth);
      return json(res, 200, { ok: true });
    }
    if (route === '/api/logout' && req.method === 'POST') {
      if (auth) db.prepare('DELETE FROM sessions WHERE digest = ?').run(auth.digest);
      res.setHeader('Set-Cookie', sessionCookie('', 0));
      return json(res, 200, { ok: true });
    }
    if (!auth) fail(401, 'Sign in to continue.');
    const activeBranch = resolveActiveBranch(auth.user);

    if (route.startsWith('/api/admin/') && auth.user.role !== 'admin') fail(403, 'This action requires an administrator account.');
    if (route.startsWith('/api/root/') && !isRootUser(auth.user)) fail(403, 'This action requires the main administrator account.');

    if (route === '/api/state' && req.method === 'GET') {
      return json(res, 200, stateFor(auth.user, validWorkDate(url.searchParams.get('date') || plant.date()), activeBranch));
    }
    if (route === '/api/analytics' && req.method === 'GET') {
      if (auth.user.role !== 'admin') fail(403, 'This action requires an administrator account.');
      if (!activeBranch) fail(403, 'Main administrator access is overview and analytics only. Use Branch Analysis from the overview dashboard.');
      const date = validWorkDate(url.searchParams.get('date') || plant.date());
      const rawStart = url.searchParams.get('startDate');
      const daysParam = Number(url.searchParams.get('days') || 7);
      const days = Number.isInteger(daysParam) ? Math.min(90, Math.max(1, daysParam)) : 7;
      const rawAsset = url.searchParams.get('asset');
      const asset = rawAsset ? authorizedAsset(auth.user, rawAsset, activeBranch) : null;
      const group = url.searchParams.get('group') || null;
      return json(res, 200, branchAnalytics(activeBranch, date, days, asset, { customStartDate: rawStart || null, filterGroup: group }));
    }
    if (route === '/api/root/analytics' && req.method === 'GET') {
      const date = validWorkDate(url.searchParams.get('date') || plant.date());
      const rawStart = url.searchParams.get('startDate');
      const daysParam = Number(url.searchParams.get('days') || 7);
      const days = Number.isInteger(daysParam) ? Math.min(90, Math.max(1, daysParam)) : 7;
      const filterBranch = url.searchParams.get('branch') || null;
      const group = url.searchParams.get('group') || null;
      return json(res, 200, rootAnalytics(date, days, { customStartDate: rawStart || null, filterBranch, filterGroup: group }));
    }
    if (route === '/api/root/branches' && req.method === 'GET') {
      return json(res, 200, { branches: branchOverview(validWorkDate(url.searchParams.get('date') || plant.date())) });
    }
    if (route === '/api/root/branch' && req.method === 'GET') {
      const date = validWorkDate(url.searchParams.get('date') || plant.date());
      const daysParam = Number(url.searchParams.get('days') || 7);
      const days = Number.isInteger(daysParam) ? Math.min(90, Math.max(1, daysParam)) : 7;
      return json(res, 200, { branch: branchDetail(branchId(url.searchParams.get('id')), date, days) });
    }
    if (route === '/api/root/trends' && req.method === 'GET') {
      const date = validWorkDate(url.searchParams.get('date') || plant.date());
      const daysParam = Number(url.searchParams.get('days') || 7);
      const days = Number.isInteger(daysParam) ? Math.min(90, Math.max(1, daysParam)) : 7;
      return json(res, 200, rootTrends(date, days));
    }
    if (route.startsWith('/api/admin/') && !activeBranch) {
      fail(403, 'Main administrator access is overview and analytics only. Sign in with a branch sub-administrator account to manage branch operations.');
    }
    if (route === '/api/admin/operators' && req.method === 'GET') {
      const accounts = db.prepare('SELECT * FROM users WHERE branch_id = ? ORDER BY role, username').all(activeBranch).map(userView);
      return json(res, 200, { accounts });
    }
    if (route === '/api/admin/equipment' && req.method === 'GET') {
      return json(res, 200, { assets: assetsForBranch(activeBranch) });
    }
    if (req.method !== 'POST') fail(404, 'This page was not found.');

    const body = await readBody(req, route === '/api/admin/import' ? 8 * 1024 * 1024 : undefined);
    auth = session(req);
    if (!auth) fail(401, 'Sign in to continue.');
    const { user } = auth;
    const postBranch = resolveActiveBranch(user);

    if (route.startsWith('/api/admin/') && user.role !== 'admin') fail(403, 'This action requires an administrator account.');
    if (route.startsWith('/api/root/') && !isRootUser(user)) fail(403, 'This action requires the main administrator account.');
    if (route === '/api/branch/approve-delete' && (user.role !== 'admin' || isRootUser(user))) {
      fail(403, 'This action requires the branch sub-administrator account.');
    }
    if ((route.startsWith('/api/admin/') || route.startsWith('/api/timers/')) && !postBranch) {
      fail(403, 'Main administrator access is overview and analytics only. Sign in with a branch sub-administrator or operator account for branch operations.');
    }

    let result;
    switch (route) {
      case '/api/root/branches': result = { branch: await createBranch(body) }; break;
      case '/api/root/request-delete-branch': requestBranchDeletion(branchId(body.id)); result = { ok: true }; break;
      case '/api/root/delete-branch': deleteBranch(branchId(body.id)); result = { ok: true }; break;
      case '/api/branch/approve-delete': approveBranchDeletion(user); result = { ok: true }; break;
      case '/api/timers/start': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const fields = activityFields(body);
        result = transaction(() => {
          const start = Date.now();
          const date = plant.date(start);
          if (body.date !== date) fail(409, 'Select the current work date to start a new timer.');
          ensureFree(postBranch, asset, start, null);
          return { id: addEntry({ branch: postBranch, asset, date, fields, start, end: null, initialActivity: body.pending === true ? 'pending' : fields.type, startedBy: user.username }) };
        });
        break;
      }
      case '/api/timers/mark-stop': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const id = validId(body.id);
        const entry = getActive(postBranch, asset, id);
        const now = Date.now();
        if (now <= entry.start_ms) fail(409, 'The server clock is earlier than the timer start. Try again shortly.');
        result = { mark: `${now}.${markSignature(auth, id, now)}`, endedAt: now };
        break;
      }
      case '/api/timers/stop': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const id = validId(body.id);
        const fields = activityFields(body);
        const end = markedEnd(auth, id, body.mark);
        result = transaction(() => {
          const entry = getActive(postBranch, asset, id);
          interval(entry.start_ms, end);
          ensureFree(postBranch, asset, entry.start_ms, end, id);
          db.prepare('UPDATE entries SET activity = ?, inside = ?, notes = ?, end_ms = ?, stopped_by = ?, revision = revision + 1 WHERE id = ? AND branch_id = ?')
            .run(fields.type, fields.inside, fields.notes, end, user.username, id, postBranch);
          return { duration: end - entry.start_ms };
        });
        break;
      }
      case '/api/admin/timers/switch': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const id = validId(body.id);
        const fields = activityFields(body);
        result = transaction(() => {
          const entry = getActive(postBranch, asset, id);
          const now = Date.now();
          interval(entry.start_ms, now);
          ensureFree(postBranch, asset, entry.start_ms, now, id);
          db.prepare('UPDATE entries SET end_ms = ?, stopped_by = ?, revision = revision + 1 WHERE id = ? AND branch_id = ?')
            .run(now, user.username, id, postBranch);
          ensureFree(postBranch, asset, now, null);
          return { id: addEntry({ branch: postBranch, asset, date: entry.work_date, fields, start: now, end: null, startedBy: user.username }) };
        });
        break;
      }
      case '/api/admin/entries': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const date = validWorkDate(body.date);
        const fields = activityFields(body);
        const { start, end } = body;
        interval(start, end);
        result = transaction(() => {
          if (!body.id) {
            ensureFree(postBranch, asset, start, end);
            return { id: addEntry({ branch: postBranch, asset, date, fields, start, end, editedBy: user.username }) };
          }
          const id = validId(body.id);
          ensureFree(postBranch, asset, start, end, id);
          const updated = db.prepare(`UPDATE entries SET activity = ?, inside = ?, notes = ?, start_ms = ?, end_ms = ?, edited_by = ?, revision = revision + 1
            WHERE id = ? AND branch_id = ? AND asset = ? AND work_date = ? AND end_ms IS NOT NULL AND revision = ?`)
            .run(fields.type, fields.inside, fields.notes, start, end, user.username, id, postBranch, asset, date, validRevision(body.revision));
          if (!updated.changes) fail(409, 'This entry changed. Close it and reopen the latest entry.');
          return { id };
        });
        break;
      }
      case '/api/admin/delete-entry': {
        const id = validId(body.id);
        const rev = validRevision(body.revision);
        transaction(() => {
          const row = db.prepare('SELECT asset, branch_id FROM entries WHERE id = ? AND end_ms IS NOT NULL').get(id);
          if (!row) fail(409, 'This entry changed. Close it and reopen the latest entry.');
          if (row.branch_id !== postBranch) fail(403, 'This time entry belongs to a different branch.');
          authorizedAsset(user, row.asset, postBranch);
          const deleted = db.prepare('DELETE FROM entries WHERE id = ? AND branch_id = ? AND end_ms IS NOT NULL AND revision = ?').run(id, postBranch, rev);
          if (!deleted.changes) fail(409, 'This entry changed. Close it and reopen the latest entry.');
        });
        break;
      }
      case '/api/admin/inputs': {
        const asset = authorizedAsset(user, body.asset, postBranch);
        const date = validWorkDate(body.date);
        const values = validInputs(body.values);
        transaction(() => {
          const previous = db.prepare('SELECT values_json FROM inputs WHERE branch_id = ? AND asset = ? AND work_date = ?').get(postBranch, asset, date);
          if (JSON.stringify(body.previous ?? null) !== (previous?.values_json ?? 'null')) {
            fail(409, 'Production inputs changed in another session. Refresh them before saving.');
          }
          saveInputs(postBranch, asset, date, values);
        });
        break;
      }
      case '/api/admin/options': result = addBranchOption(postBranch, body); break;
      case '/api/admin/operators': result = { account: await saveUser(auth, body, postBranch) }; break;
      case '/api/admin/delete-operator': result = deleteUser(body.username, postBranch); break;
      case '/api/admin/equipment': result = { equipment: createEquipment(body, postBranch) }; break;
      case '/api/admin/update-equipment': result = { equipment: updateEquipment(body, user, postBranch) }; break;
      case '/api/admin/delete-equipment': result = deleteEquipment(body.id, user, postBranch); break;
      case '/api/admin/import': result = importLegacy(body, user, postBranch); break;
      default: fail(404, 'This action was not found.');
    }
    return json(res, 200, result ?? { ok: true });
  } catch (error) {
    if (!error.status) console.error(error);
    if (!res.headersSent) json(res, error.status ?? 500, { error: error.status ? error.message : 'The server could not complete this action. Try again.' });
  }
}

function openInBrowser(targetUrl) {
  if (process.platform === 'win32') {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', targetUrl], { windowsHide: true }, () => {});
    return;
  }
  if (process.platform === 'darwin') {
    const child = spawn('open', [targetUrl], { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
    return;
  }
  if (process.platform === 'linux' && (process.env.DISPLAY || process.env.WAYLAND_DISPLAY)) {
    const child = spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
  }
}

let dbClosed = false;
function closeDatabase() {
  if (dbClosed) return;
  dbClosed = true;
  try { db.close(); } catch { /* ignore close errors during shutdown */ }
}

const server = certificate ? https.createServer({ cert: fs.readFileSync(certificate), key: fs.readFileSync(privateKey) }, handle)
  : http.createServer(handle);
server.requestTimeout = 20_000;
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. If OEE Monitor is already running, open its browser address.` : error.message);
  process.exitCode = 1;
  closeDatabase();
});
server.listen(port, host, () => {
  const activePort = server.address().port;
  const name = host === '0.0.0.0' ? '127.0.0.1' : host.includes(':') ? `[${host}]` : host;
  const browserAddress = `${protocol}://${name}:${activePort}`;
  console.log(`OEE Monitor is ready at ${browserAddress}`);
  console.log(`Work time zone: ${timeZone}`);
  if (host === '0.0.0.0' || host === '::') {
    for (const address of currentInterfaces().filter((item) => item.family === 'IPv4' && !item.internal)) {
      console.log(`Operator workstation address: ${protocol}://${address.address}:${activePort}`);
    }
  }
  console.log('Leave this terminal open (or run as a systemd service) while operators use OEE Monitor.');
  if (process.argv.includes('--open') && !process.argv.includes('--no-open')) {
    openInBrowser(browserAddress);
  }
});

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  const forceExit = setTimeout(() => {
    closeDatabase();
    process.exit(0);
  }, 5000);
  forceExit.unref();
  if (server.listening) {
    server.close(() => {
      closeDatabase();
      clearTimeout(forceExit);
      process.exit(0);
    });
    if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
  } else {
    closeDatabase();
    clearTimeout(forceExit);
    process.exit(0);
  }
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

