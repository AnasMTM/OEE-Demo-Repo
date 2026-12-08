import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oee-monitor-test-'));

function startTestServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(projectRoot, 'src', 'server.cjs')], {
      cwd: projectRoot,
      env: { ...process.env, OEE_HOST: '127.0.0.1', OEE_PORT: '0', OEE_DATA_DIR: tempDataDir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`Server failed to start within 8s.\nSTDOUT: ${stdout}\nSTDERR: ${stderr}`));
    }, 8000);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      const match = stdout.match(/OEE Monitor is ready at (http:\/\/127\.0\.0\.1:\d+)/);
      if (match) {
        clearTimeout(timeout);
        resolve({ child, baseUrl: match[1] });
      }
    });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('exit', (code) => {
      clearTimeout(timeout);
      if (!stdout.includes('OEE Monitor is ready at')) {
        reject(new Error(`Server exited early with code ${code}.\nSTDERR: ${stderr}`));
      }
    });
  });
}

function cookieJar(baseUrl) {
  let cookie = '';
  return {
    async req(route, { method = 'GET', body, branch } = {}) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (branch) headers['X-OEE-Branch'] = branch;
      if (body !== undefined) {
        method = 'POST';
        headers['Content-Type'] = 'application/json';
        headers['X-OEE-Request'] = '1';
        headers.Origin = baseUrl;
      }
      const res = await fetch(`${baseUrl}${route}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* non-json */ }
      return { status: res.status, headers: res.headers, text, json };
    },
  };
}

const { child, baseUrl } = await startTestServer();

try {
  // 1. Static assets served cleanly
  for (const [route, contentType] of [
    ['/', 'text/html'],
    ['/styles.css', 'text/css'],
    ['/app.js', 'text/javascript'],
    ['/catalog.js', 'text/javascript'],
    ['/favicon.svg', 'image/svg+xml'],
  ]) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, `${route} must return 200`);
    assert.ok(res.headers.get('content-type').includes(contentType), `${route} content-type`);
  }
  console.log('✓ Static assets served from public/ and src/catalog.js');

  // 2. First-time setup provisions Main Admin (HQ), main-admin, and a ready-to-run Trial Branch with sample data
  const admin = cookieJar(baseUrl);
  assert.equal((await admin.req('/api/setup', { body: { password: 'TestAdmin#2026' } })).status, 200);

  const rootState = await admin.req('/api/state');
  assert.equal(rootState.status, 200);
  assert.equal(rootState.json.root, true);
  assert.equal(rootState.json.activeBranch, null);
  const today = rootState.json.date;
  const trialOverview = rootState.json.branches.find((b) => b.id === 'trial');
  assert.ok(trialOverview, 'Trial Branch provisioned');
  assert.equal(trialOverview.equipment, 3);
  assert.equal(trialOverview.activeTimers, 1, 'Trial Branch starts with 1 live trial timer');
  assert.ok(trialOverview.oee > 0.5 && trialOverview.oee < 1, 'Trial Branch starts with pre-seeded OEE data for HQ overview');

  // Deep read-only Branch Analysis for Trial Branch
  const trialAnalysis = await admin.req(`/api/root/branch?id=trial&date=${today}&days=7`);
  assert.equal(trialAnalysis.status, 200);
  assert.equal(trialAnalysis.json.branch.analytics.series.length, 7);
  assert.ok(trialAnalysis.json.branch.analytics.downtimeWindow.length > 0);
  assert.equal(trialAnalysis.json.branch.subAdmins[0].username, 'trial-admin');
  console.log('✓ First-time setup created Main Admin (HQ), main-admin, and pre-seeded Trial Branch');

  // 3. Main Admin is strictly Overview & Analysis only (cannot manage ANY branch even with X-OEE-Branch header)
  assert.equal((await admin.req('/api/admin/equipment', { branch: 'main' })).status, 403);
  assert.equal((await admin.req('/api/admin/operators', { branch: 'trial' })).status, 403);
  assert.equal((await admin.req('/api/analytics', { branch: 'trial' })).status, 403);
  assert.equal((await admin.req('/api/timers/start', {
    branch: 'main', body: { asset: 'M-01', date: today, type: 'production', inside: true, notes: '' },
  })).status, 403);
  assert.equal((await admin.req('/api/admin/equipment', {
    branch: 'main', body: { id: 'X-01', name: 'Blocked', group: 'Other', unit: 'units' },
  })).status, 403);
  console.log('✓ Main Admin strictly blocked (403) from branch management & timers');

  // 4. Trial Sub-Branch accounts (trial-admin, trial-op1, trial-op2) work immediately out of the box
  const trialAdmin = cookieJar(baseUrl);
  assert.equal((await trialAdmin.req('/api/login', { body: { username: 'trial-admin', password: 'TestAdmin#2026' } })).status, 200);
  const trialState = await trialAdmin.req(`/api/state?date=${today}`);
  assert.equal(trialState.status, 200);
  assert.equal(trialState.json.activeBranch, 'trial');
  assert.equal(trialState.json.assets.length, 3);
  assert.ok(trialState.json.entries.length >= 9, 'Trial Branch has pre-seeded shift entries');

  const trialOp1 = cookieJar(baseUrl);
  assert.equal((await trialOp1.req('/api/login', { body: { username: 'trial-op1', password: 'TestAdmin#2026' } })).status, 200);
  const trialOp1State = await trialOp1.req(`/api/state?date=${today}`);
  assert.equal(trialOp1State.status, 200);
  assert.equal(trialOp1State.json.entries.filter((e) => e.end === null).length, 1);

  const trialOp2 = cookieJar(baseUrl);
  assert.equal((await trialOp2.req('/api/login', { body: { username: 'trial-op2', password: 'TestAdmin#2026' } })).status, 200);
  console.log('✓ Trial Sub-Branch admin & operators ready immediately after setup');

  // 5. main-admin manages Main branch cleanly
  const mainAdmin = cookieJar(baseUrl);
  assert.equal((await mainAdmin.req('/api/login', { body: { username: 'main-admin', password: 'TestAdmin#2026' } })).status, 200);
  const mainState = await mainAdmin.req(`/api/state?date=${today}`);
  assert.equal(mainState.status, 200);
  assert.equal(mainState.json.activeBranch, 'main');
  assert.equal(mainState.json.assets.length, 5);
  assert.equal(mainState.json.entries.length, 0, 'Main branch starts spotless with zero sample entries');
  console.log('✓ main-admin manages clean Main branch independently');

  // 6. New branch creation rejects missing machines/operators (no defaults) and isolates time tracking
  assert.equal((await admin.req('/api/root/branches', {
    body: { id: 'bad', name: 'Bad Branch', username: 'bad-admin', password: 'BadAdmin#2026' },
  })).status, 400);

  const customRes = await admin.req('/api/root/branches', {
    body: {
      id: 'kandy', name: 'Kandy Plant', username: 'kandy-admin', password: 'KandyAdmin#2026',
      machines: [
        { code: 'M-01', name: 'Kandy Extruder', group: 'Production', unit: 'units' },
        { code: 'KP-02', name: 'Kandy Packer', group: 'Packaging', unit: 'packs' },
      ],
      operators: [
        { username: 'kandy-op1', displayName: 'Kandy Operator', password: 'KandyOp1#2026', enabled: true, machineCodes: ['M-01', 'KP-02'] },
      ],
    },
  });
  assert.equal(customRes.status, 200, customRes.text);
  const kandyM01 = customRes.json.branch.machines.find((m) => m.code === 'M-01').id;
  assert.notEqual(kandyM01, 'M-01');

  const kandyAdmin = cookieJar(baseUrl);
  assert.equal((await kandyAdmin.req('/api/login', { body: { username: 'kandy-admin', password: 'KandyAdmin#2026' } })).status, 200);

  // Simultaneous timers on Main M-01 and Kandy M-01 run independently; overlaps in same branch fail (409)
  assert.equal((await mainAdmin.req('/api/timers/start', {
    body: { asset: 'M-01', date: today, type: 'production', inside: true, notes: '' },
  })).status, 200);
  assert.equal((await mainAdmin.req('/api/timers/start', {
    body: { asset: 'M-01', date: today, type: 'setup', inside: true, notes: '' },
  })).status, 409);
  assert.equal((await kandyAdmin.req('/api/timers/start', {
    body: { asset: kandyM01, date: today, type: 'production', inside: true, notes: '' },
  })).status, 200);

  const now = Date.now();
  const entryRes = await mainAdmin.req('/api/admin/entries', {
    body: { asset: 'M-02', date: today, type: 'production', inside: true, start: now - 600_000, end: now - 300_000, notes: 'Block 1' },
  });
  assert.equal(entryRes.status, 200);
  assert.equal((await mainAdmin.req('/api/admin/entries', {
    body: { asset: 'M-02', date: today, type: 'repair', inside: false, start: now - 450_000, end: now - 200_000, notes: 'Overlap' },
  })).status, 409);
  assert.equal((await kandyAdmin.req('/api/admin/delete-entry', {
    body: { id: entryRes.json.id, revision: 1 },
  })).status, 403);
  console.log('✓ Custom onboarding, per-branch non-overlapping timers, and cross-branch isolation verified');

  // 7. Operator deletion (preserving timer starter/stopper history) & role/branch protections
  assert.equal((await mainAdmin.req('/api/admin/operators', {
    body: {
      username: 'temp-op', displayName: 'Temporary Operator', password: 'TempOpPass#2026',
      enabled: true, assetIds: ['M-03'], create: true,
    },
  })).status, 200);
  const tempOp = cookieJar(baseUrl);
  assert.equal((await tempOp.req('/api/login', { body: { username: 'temp-op', password: 'TempOpPass#2026' } })).status, 200);

  // temp-op starts a timer on M-03, main-admin stops it -> records both startedBy and stoppedBy
  const startOpRes = await tempOp.req('/api/timers/start', {
    body: { asset: 'M-03', date: today, type: 'production', inside: true, notes: 'Shift check' },
  });
  assert.equal(startOpRes.status, 200);
  await new Promise((resolve) => setTimeout(resolve, 25));
  const markRes = await mainAdmin.req('/api/timers/mark-stop', { body: { asset: 'M-03', id: startOpRes.json.id } });
  assert.equal(markRes.status, 200);
  assert.equal((await mainAdmin.req('/api/timers/stop', {
    body: { asset: 'M-03', id: startOpRes.json.id, mark: markRes.json.mark, type: 'repair', inside: false, notes: 'Belt check' },
  })).status, 200);

  // Verify operator state hides completed shift activity entries (only active timers are returned to operators)
  const tempOpState = await tempOp.req(`/api/state?date=${today}`);
  assert.equal(tempOpState.status, 200);
  assert.equal(tempOpState.json.entries.find((e) => e.id === startOpRes.json.id), undefined, 'Completed shift entries must not be exposed to operators');
  assert.ok(tempOpState.json.entries.every((e) => e.end === null), 'Operators only receive active timers');

  // Verify branch admin receives both startedBy & stoppedBy for the Info column
  const adminWithEntry = await mainAdmin.req(`/api/state?date=${today}`);
  const adminEntry = adminWithEntry.json.entries.find((e) => e.id === startOpRes.json.id);
  assert.equal(adminEntry?.startedBy, 'temp-op');
  assert.equal(adminEntry?.stoppedBy, 'main-admin');

  // Guard checks: operator cannot delete, HQ admin cannot delete, cross-branch admin cannot delete, admin account cannot be deleted
  assert.equal((await tempOp.req('/api/admin/delete-operator', { body: { username: 'temp-op' } })).status, 403);
  assert.equal((await admin.req('/api/admin/delete-operator', { branch: 'main', body: { username: 'temp-op' } })).status, 403);
  assert.equal((await kandyAdmin.req('/api/admin/delete-operator', { body: { username: 'temp-op' } })).status, 403);
  assert.equal((await mainAdmin.req('/api/admin/delete-operator', { body: { username: 'main-admin' } })).status, 409);

  // Branch admin deletes temp-op -> succeeds, revokes active session & login, keeps historical entry attribution
  assert.equal((await mainAdmin.req('/api/admin/delete-operator', { body: { username: 'temp-op' } })).status, 200);
  assert.equal((await mainAdmin.req('/api/admin/delete-operator', { body: { username: 'temp-op' } })).status, 404);
  assert.equal((await tempOp.req(`/api/state?date=${today}`)).status, 401);
  assert.equal((await tempOp.req('/api/login', { body: { username: 'temp-op', password: 'TempOpPass#2026' } })).status, 401);

  const afterDelState = await mainAdmin.req(`/api/state?date=${today}`);
  const preserved = afterDelState.json.entries.find((e) => e.id === startOpRes.json.id);
  assert.equal(preserved?.startedBy, 'temp-op', 'Deleted operator startedBy attribution preserved');
  assert.equal(preserved?.stoppedBy, 'main-admin', 'StoppedBy attribution preserved');
  console.log('✓ Operator deletion, session revocation, role guards, and timer Info attribution verified');

  // 8. Named product runs, Packaging product + custom brand saved scrollable options, & Operator daily targets
  const savePkgRes = await mainAdmin.req('/api/admin/inputs', {
    body: {
      asset: 'M-03', date: today, previous: null,
      values: {
        productRuns: [{
          id: 'pkg-run-1', name: 'Morning Shift Packing', product: 'Penne Rigate',
          brand: 'Golden Harvest', packSize: '400g', plannedMinutes: 480,
          idealCycleSeconds: 1.2, plannedQuantity: 12000, total: 6000, rejected: 50,
        }],
      },
    },
  });
  assert.equal(savePkgRes.status, 200, savePkgRes.text);
  assert.equal((await mainAdmin.req('/api/admin/inputs', {
    body: {
      asset: 'M-01', date: today, previous: null,
      values: {
        productRuns: [{
          id: 'prod-run-1', name: 'Extruder Batch A', product: 'Elbow',
          brand: '', packSize: '', plannedMinutes: 420,
          idealCycleSeconds: 1.1, plannedQuantity: 15000, total: null, rejected: null,
        }],
      },
    },
  })).status, 200);

  // Saved products & custom brands appear in branch admin state.options (isolated per branch)
  const mainWithOpts = await mainAdmin.req(`/api/state?date=${today}`);
  assert.ok(mainWithOpts.json.options.products.includes('Penne Rigate'));
  assert.ok(mainWithOpts.json.options.products.includes('Elbow'));
  assert.ok(mainWithOpts.json.options.brands.includes('Golden Harvest'));
  assert.ok(mainWithOpts.json.options.brands.includes('Roza'));

  const optRes = await mainAdmin.req('/api/admin/options', { body: { kind: 'brand', value: 'SunStar' } });
  assert.equal(optRes.status, 200);
  assert.ok(optRes.json.options.brands.includes('SunStar'));

  const kandyState = await kandyAdmin.req(`/api/state?date=${today}`);
  assert.ok(!kandyState.json.options.brands.includes('Golden Harvest'), 'Saved options isolated per branch');
  assert.ok(!kandyState.json.options.products.includes('Penne Rigate'), 'Saved products isolated per branch');

  // Operator receives read-only daily product & target for assigned machines only
  assert.equal((await mainAdmin.req('/api/admin/operators', {
    body: {
      username: 'target-op', displayName: 'Packing Operator', password: 'TargetOp#2026',
      enabled: true, assetIds: ['M-03'], create: true,
    },
  })).status, 200);
  const targetOp = cookieJar(baseUrl);
  assert.equal((await targetOp.req('/api/login', { body: { username: 'target-op', password: 'TargetOp#2026' } })).status, 200);
  const opTargetState = await targetOp.req(`/api/state?date=${today}`);
  assert.equal(opTargetState.status, 200);
  assert.deepEqual(opTargetState.json.assets.map((a) => a.id), ['M-03'], 'Operator only receives assigned equipment');
  const opRuns = opTargetState.json.inputs[`M-03/${today}`]?.productRuns;
  assert.equal(opRuns?.length, 1);
  assert.equal(opRuns[0].name, 'Morning Shift Packing');
  assert.equal(opRuns[0].product, 'Penne Rigate');
  assert.equal(opRuns[0].brand, 'Golden Harvest');
  assert.equal(opRuns[0].packSize, '400g');
  assert.equal(opRuns[0].plannedQuantity, 12000);
  assert.equal(opTargetState.json.inputs[`M-01/${today}`], undefined, 'Unassigned machine targets are hidden from operator');
  assert.equal((await targetOp.req('/api/admin/options', { body: { kind: 'product', value: 'Blocked' } })).status, 403);
  assert.equal((await admin.req('/api/admin/options', { branch: 'main', body: { kind: 'product', value: 'Blocked' } })).status, 403);
  console.log('✓ Named product runs, saved scrollable product/brand options, and operator daily targets verified');

  // 9. Vorne-inspired rich analytics (TEEP, Six Big Losses, Multi-line Timeline, Hierarchy, Dual-Axis Pareto, Ranked Top Losses, Hourly & Pivot cubes, HQ read-only analytics)
  const analyticsJsRes = await fetch(`${baseUrl}/analytics.js`);
  assert.equal(analyticsJsRes.status, 200, '/analytics.js must return 200');
  assert.ok(analyticsJsRes.headers.get('content-type').includes('text/javascript'), '/analytics.js content-type');

  const trialRich = await trialAdmin.req(`/api/analytics?date=${today}&days=7`);
  assert.equal(trialRich.status, 200);
  const ta = trialRich.json;
  assert.equal(ta.days, 7);
  assert.equal(ta.series.length, 7);
  assert.equal(ta.hourlySeries.length, 24);
  assert.ok(ta.summary.oee > 0.5 && ta.summary.oee < 1, '7-day Trial OEE in realistic range');
  assert.ok(ta.summary.teep > 0 && ta.summary.teep < ta.summary.oee, 'TEEP strictly below OEE on single-shift schedule');
  assert.ok(ta.summary.utilization > 0 && ta.summary.utilization <= 1, 'Utilization computed');
  assert.ok(ta.summary.hiddenFactoryMinutes > 0, 'Hidden Factory Time computed');
  assert.ok(ta.summary.sixBigLosses && ta.summary.sixBigLosses.changeoverMinutes >= 0, 'Six Big Losses present');
  assert.ok(ta.previousSummary.plannedMinutes > 0, 'Previous 7-day comparison period populated');
  assert.equal(ta.hierarchy.type, 'branch');
  assert.ok(ta.hierarchy.children.length >= 2, 'Hierarchy contains equipment groups');
  assert.equal(ta.timeline.rows.length, 3, 'Timeline includes all 3 Trial Branch machines');
  assert.ok(ta.timeline.rows.every((r) => r.segments.length >= 3), 'Every Trial machine has multi-segment shift timeline');
  assert.ok(ta.pareto.length >= 3, 'Pareto contains multiple downtime causes');
  assert.ok(Math.abs(ta.pareto[ta.pareto.length - 1].cumulativePct - 1) < 0.001, 'Pareto cumulativePct ends at 100%');
  assert.ok(ta.topLosses.length >= 3, 'Top Losses ranked table populated');
  assert.ok(ta.topLosses.some((l) => l.prevMinutes > 0), 'Top Losses carries previous period comparison');
  assert.ok(ta.pivotData.daily.length >= 21, 'Pivot daily cube has 3 machines x 7 days');
  assert.ok(ta.pivotData.hourly.length > 0, 'Pivot hourly cube populated');
  assert.ok(ta.pivotData.losses.length > 0, 'Pivot losses cube populated');

  // Custom date range support
  const customRangeStart = ta.series[2].date;
  const customRangeRes = await trialAdmin.req(`/api/analytics?date=${today}&startDate=${customRangeStart}`);
  assert.equal(customRangeRes.status, 200);
  assert.equal(customRangeRes.json.days, 5);
  assert.equal(customRangeRes.json.startDate, customRangeStart);

  // HQ read-only /api/root/analytics works for Main Admin and strictly returns 403 for Branch Admin & Operator
  assert.equal((await trialAdmin.req(`/api/root/analytics?date=${today}&days=7`)).status, 403);
  assert.equal((await trialOp1.req(`/api/root/analytics?date=${today}&days=7`)).status, 403);
  const hqRich = await admin.req(`/api/root/analytics?date=${today}&days=7`);
  assert.equal(hqRich.status, 200);
  assert.equal(hqRich.json.hierarchy.type, 'enterprise');
  assert.ok(hqRich.json.hierarchy.children.length >= 3, 'Enterprise hierarchy includes Main, Trial, and Kandy branches');
  assert.ok(hqRich.json.timeline.rows.length >= 10, 'Enterprise plant timeline aggregates all branches');
  assert.ok(hqRich.json.summary.teep > 0, 'Enterprise TEEP computed');
  console.log('✓ Rich Vorne analytics (TEEP, Six Big Losses, Timeline, Hierarchy, Pareto, Top Losses, Pivot, HQ read-only) verified');

  console.log('\nALL TESTS PASSED');
} finally {
  child.kill('SIGTERM');
  fs.rmSync(tempDataDir, { recursive: true, force: true });
}
