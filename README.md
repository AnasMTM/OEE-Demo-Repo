# OEE Monitor

Industrial **Overall Equipment Effectiveness (OEE)** monitoring and shop-floor time-tracking web application built on zero-dependency **Node.js + SQLite (`node:sqlite`)**. Designed for local plant servers and private factory LANs with offline reliability.

## Features

- **Shop-Floor Andon Scoreboard (TV / Kiosk Mode)**: High-contrast live wall display with Running Normally (green), Down Alert full-bleed crimson hero (`Down: <Reason>` + live stop clock), Changeover (amber), and Planned Stop (blue) states, giant Target vs Actual counters, Efficiency / Total Down / Quality readouts, full-width multi-color shift timeline bar, Auto-Cycle lines toggle, and Fullscreen TV mode.
- **Synchronized Multi-Line Plant Timeline**: Stacked color-coded production state timeline across all machines (or across all branches for HQ Admin) with note callout badges, interactive zoom/pan controls, and click-to-inspect segment details.
- **All Production Hierarchy & 8-Card KPI Dashboards**: Collapsible `Enterprise → Branch → Group → Machine` tree table with live state, reason, active product, vertical OEE traffic-light pills, counts, and run/stop times — paired with 8 structured KPI metric cards (*Counts & Speed*, *Cycles*, *Production Time & MTBF/MTTR*, *Targets*, *OEE*, *Six Big Losses*, *TEEP*, and *Fleet Activity*).
- **Advanced Analytics, Dual-Axis Pareto, Top Losses & TEEP (Hidden Factory)**: Searchable Built-In Views dropdown (8 views), interactive 6-card Sparkline KPI Bar with period-over-period trends, dynamic KPI Trend Chart with linear regression trendline (`H`/`D`/`W`), classic Dual-Axis Downtime Pareto chart, Ranked Top Losses & Changeover Overview with proportional crimson bars and previous-period comparison, and 24-hour Hidden Factory TEEP capacity waterfall.
- **Interactive Multi-Dimensional Pivot Table**: Cross-tabulate weighted OEE, Availability, Performance, Quality, TEEP, counts, and run/down times across configurable Row dimensions (*Hierarchy*, *Machine*, *Group*, *Product*, *Brand*, *Loss Reason*, *Day of Week*) and Column dimensions (*Date*, *Day of Week*, *Shift Hour*, *Group*, *Product*) with Totals and CSV export.
- **Main Admin — HQ Overview & Analysis Only (`admin`)**: Monitors enterprise-wide OEE/TEEP KPIs, Enterprise Hierarchy, multi-branch Plant Timeline, Analytics & TEEP, Enterprise Pivot Table, and read-only Branch Analysis. Main Admin cannot edit or operate inside sub-branches.
- **Dedicated Sub-Branch Administration & Isolation**: Each branch has its own sub-administrator (`main-admin`, `trial-admin`, or custom `<branch>-admin`) and strictly isolated equipment, operators, non-overlapping time logs, active timers, production inputs, and reports.
- **Custom Branch Onboarding & Ready-to-Run Trial Environment**: 3-step branch onboarding wizard requiring explicit machines and operators, plus pre-seeded 14-day **Trial Branch** (`trial-admin`, `trial-op1`, `trial-op2`) while keeping **Main branch** (`main-admin`) clean for production.

## Accounts Created on First-Time Setup

All initial accounts below use the password you choose on the first-launch setup screen (you can change individual passwords later under each branch's **Administration**):

| Account | Role & Access |
| --- | --- |
| `admin` | **Main Administrator (HQ)** — Enterprise All Production, Plant Timeline, Analytics & TEEP, Pivot Table, Branch Analysis, and opening/removing branches only |
| `main-admin` | **Main Branch Sub-Administrator** — manages Main branch (`M-01`–`M-05` and production operators) |
| `trial-admin` | **Trial Sub-Branch Administrator** — manages the pre-seeded **Trial Branch** (`TR-01`–`TR-03`) |
| `trial-op1` | **Trial Operator** — shop-floor timer & Andon Scoreboard access for `TR-01` (Trial Extruder Line 1) |
| `trial-op2` | **Trial Operator** — shop-floor timer & Andon Scoreboard access for `TR-02` & `TR-03` (Trial Packaging) |

## Project Structure

```text
oee-monitor/
├── package.json                     # Project metadata and npm scripts
├── .env.example                     # Configuration environment variables reference
├── .gitignore                       # Ignores runtime data/ database and OS files
├── README.md                        # Quick start and architecture overview
├── start-oee-monitor.sh             # Linux local launcher (auto-bootstraps portable Node.js 24 if needed)
├── start-on-plant-network.sh        # Linux plant LAN launcher (0.0.0.0)
├── LINUX_QUICKSTART.txt             # Plain-text Linux quick start guide
├── scripts/
│   ├── install-node-linux.sh        # Portable Node.js 24 LTS downloader for Linux (SHA-256 verified, no sudo)
│   ├── install-systemd-service.sh   # Systemd background service installer (--user or --system)
│   └── install-desktop-entry.sh     # Optional Linux desktop application menu shortcut installer
├── docs/
│   └── Setup_and_operator_guide.md  # Full plant setup & operator instructions
├── public/                          # Static frontend web assets
│   ├── index.html                   # Semantic HTML5 shell, Analytics Hub, Timeline, Scoreboard & modals
│   ├── styles.css                   # Light/Dark industrial design system, Andon & print CSS
│   ├── analytics.js                 # Andon Scoreboard, Multi-Line Timeline, KPI Grids, Pareto, TEEP & Pivot module
│   ├── app.js                       # Client state, live timer sync, charts, wizard UI & bindings
│   └── favicon.svg                  # Application icon
├── src/                             # Backend server & shared domain logic
│   ├── server.cjs                   # HTTP/HTTPS server, auth, SQLite storage & rich OEE/TEEP analytics API
│   └── catalog.js                   # Shared activity catalog, defaults & plant calendar
└── tests/
    └── api.test.mjs                 # Self-contained automated API, analytics & isolation tests
```

## Quick Start

### Requirements
- **Linux** (Ubuntu, Debian, Fedora, RHEL/Rocky/Alma, Arch, etc. — x64, arm64, armv7l) with **Node.js 22.5+** (Node.js 24 LTS recommended, built-in `node:sqlite`).
- Zero `npm install` needed — no third-party packages required.
- If Node.js 22.5+ is not installed yet (or your distribution ships an older Node.js 18/20), **`./start-oee-monitor.sh`** automatically offers to download official portable Node.js 24 LTS into `oee-monitor/runtime/bin/node` (SHA-256 verified, no `sudo` required).

### Run on Linux
```bash
tar -xzf OEE_Monitor_Linux.tar.gz
cd oee-monitor

./start-oee-monitor.sh          # Local workstation (http://127.0.0.1:8787, auto-opens browser on desktop)
./start-on-plant-network.sh     # Plant LAN (0.0.0.0:8787 for shop-floor PCs/tablets)
```

### Run as a Linux Background Service (`systemd`)
```bash
# Dedicated plant server (auto-starts on boot, listens on 0.0.0.0:8787):
sudo ./scripts/install-systemd-service.sh --system
sudo systemctl status oee-monitor

# Per-user background service (no sudo required):
./scripts/install-systemd-service.sh --user
systemctl --user status oee-monitor
```

### Run via npm
```bash
npm start                 # Local workstation only (http://127.0.0.1:8787)
npm run start:network     # Plant LAN (0.0.0.0:8787)
npm run start:linux       # Linux launcher with .env and Node auto-bootstrap
npm run check             # Syntax check backend & frontend
npm test                  # Run automated API, HQ-isolation, overlap & trial tests
```

See [`LINUX_QUICKSTART.txt`](LINUX_QUICKSTART.txt), [`.env.example`](.env.example), and [`docs/Setup_and_operator_guide.md`](docs/Setup_and_operator_guide.md) for full configuration, firewall, headless SSH setup, and operator instructions.
