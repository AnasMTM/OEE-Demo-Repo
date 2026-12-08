# OEE Monitor setup and operator guide

## Start the app

1. Keep the entire **`oee-monitor`** folder intact (`package.json`, `src/`, `public/`, `docs/`, `tests/`, `scripts/`, and the `.sh` launchers). On the Linux computer that stores shared records, run **`./start-oee-monitor.sh`** for local use, or **`./start-on-plant-network.sh`** to serve operator workstations on a private plant network. For dedicated plant servers, install it as a background service with `sudo ./scripts/install-systemd-service.sh --system` (or `./scripts/install-systemd-service.sh --user` without `sudo`). You can also launch from a terminal with `npm start` or `npm run start:network`. Run one server instance at a time.
2. When running in a terminal, leave the terminal open while people use the app (or use the `systemd` service for background operation). If your browser does not open automatically, open the first address shown in the terminal output. The default is `http://127.0.0.1:8787`. On a headless SSH server, forward the port (`ssh -L 8787:127.0.0.1:8787 user@server`) to complete first-time setup from your workstation browser.
3. On first launch, choose an initial password of at least 10 characters. This creates:
   - **`admin`** (**Main Administrator / HQ**): opens **Branch OEE overview** (strictly overview & analysis only — cannot manage sub-branch machines or timers).
   - **`main-admin`** (**Main Branch Sub-Administrator**): sign in with this account to manage **Main branch** (`M-01`–`M-05`), enable the five production operator accounts, and record real plant data.
   - **`trial-admin`**, **`trial-op1`**, and **`trial-op2`** (**Trial Sub-Branch**): pre-enabled with sample data and a live trial timer so both Main Admin (overview & analysis) and Sub-Branch users (operations & timers) can trial the full system immediately.

The launcher supports Node.js 22.5+ (Node.js 24 LTS recommended) with `node:sqlite`, and can bootstrap a SHA-256 verified portable Linux runtime into `runtime/bin/node` without `sudo`. Other workstations only need a modern browser (allow TCP port `8787` in `ufw` or `firewalld` for plant LAN access). For encrypted HTTPS sign-in, plant IT can provide `OEE_CERT` and `OEE_KEY`, and configure a local hostname using `OEE_ALLOWED_HOSTS` (or put them in `.env`). The work date uses `Asia/Colombo` by default and can be overridden with `OEE_TIME_ZONE`.

## Default Main branch accounts

| Username | Role / Equipment |
| --- | --- |
| `main-admin` | Main Branch Sub-Administrator (all Main branch equipment & accounts) |
| `pasta` | Pasta Production Machine (`M-01`) |
| `spaghetti` | Spaghetti Production Machine (`M-02`) |
| `packaging1` | Line 1 Packaging Machine (`M-03`) |
| `packaging2` | Line 2 Packaging Machine (`M-04`) |
| `spaghetti-pack` | Spaghetti Packaging Machine (`M-05`) |

Sign in as `main-admin` and open **Administration** to set passwords and enable operator sign-in for each production line.

## Multiple branches, HQ overview & Trial Branch

- **Main Administrator (`admin`) — Overview & Analysis Only**:
  - Views **Branch OEE overview** (enterprise KPIs, multi-branch 7/14-day OEE trend chart, branch comparison bars, and branch table).
  - Clicks **Analysis** on any branch to inspect read-only branch analytics: 7-day OEE trend, 7-day Downtime Pareto breakdown, output totals, product/packaging summary, and per-machine OEE.
  - Cannot edit machines, operators, production inputs, or timers inside any sub-branch.
- **Separate, non-overlapping time tracking per branch**: Every branch maintains strictly isolated equipment, operator accounts, time entries, active timers, production inputs, and OEE metrics. Timers and manual entries cannot overlap on a machine, and records in one branch never collide with another branch.
- **Open a new branch (no defaults)**: Click **Add branch** on **Branch OEE overview** to launch the 3-step onboarding wizard:
  1. **Branch & Sub-Admin**: Branch name, Branch ID, sub-administrator username, and password.
  2. **Machine Info**: Exact machines operating in that branch (no default machines are cloned).
  3. **Operator Info**: Operator accounts, passwords, and machine assignments from Step 2.
- **Trial Branch (`trial`)**: Automatically provisioned with `trial-admin`, `trial-op1` (`TR-01`), `trial-op2` (`TR-02`, `TR-03`), and 7 days of sample trial records so you can trial both the HQ Admin overview/analysis view and sub-branch operations safely without touching **Main branch** data. When finished trialing, remove **Trial Branch** using the dual-approval deletion workflow (`admin` requests deletion → `trial-admin` approves → `admin` confirms deletion).

## Visual analytics, theme & reporting

- **Light / Dark theme toggle**: Click the moon/sun button in the top navigation bar to switch between **Light Industrial** and **Control-Room Dark** themes.
- **Equipment Tracker** (Branch Sub-Admin): Radial SVG OEE gauges, interactive **Shift activity timeline**, manual time entry editing, and live **Production inputs** calculations.
- **OEE Report & Analytics** (Branch Sub-Admin): Live plant-floor status tiles, 7/14-day OEE trend charts, **Downtime Pareto** loss breakdowns, group filtering, printable shift summaries (**Print summary**), and aligned CSV exports (**Export OEE CSV**).

## Record time as an operator

1. Sign in with your operator username and password and select your assigned machine.
2. Press **Start timer** to begin timing immediately. A machine can have one active timer at a time.
3. When the activity ends, press **Stop timer** and tap the completed activity chip. For non-production work, select **Planned downtime** or **Unplanned downtime**, add optional notes, then press **Save completed activity**. Today’s recorded shift entries appear below the timer for quick confirmation.

## Keep existing records

For records from the original browser-only app, export your backup JSON and sign in as `main-admin` to use **Administration → Import previous records**.

The SQLite database lives in the `data` folder inside `oee-monitor`. To back up or move to another computer, close OEE Monitor and copy the whole `oee-monitor` folder including `data`.
