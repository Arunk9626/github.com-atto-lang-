# Architecture & Phase Plan — Atto-Lang CyberShield AI

## 1. Project Structure (Phase 1)
```text
/
├── index.html                          # Entry HTML with Plus Jakarta Sans, DM Sans, JetBrains Mono
├── metadata.json                       # Application metadata (Atto-Lang CyberShield AI)
├── package.json                        # Scripts and dependencies
├── README.md                           # Overview, status, and GitHub setup
├── docs/
│   ├── ARCHITECTURE.md                 # Module map, data contracts, and phase plan
│   └── INSTALLATION.md                 # Local setup and GitHub instructions
└── src/
    ├── App.tsx                         # Root layout controller and state orchestration
    ├── index.css                       # Tailwind CSS v4 tokens and reduced-motion rules
    ├── types/
    │   └── cybershield.ts              # Typed contracts mirroring Phase 2 PostgreSQL schema
    ├── data/
    │   └── demoFixtures.ts             # Explicitly labelled synthetic DEMO DATA
    ├── services/
    │   └── dataService.ts              # Async service abstraction for Phase 2 REST swap
    ├── utils/
    │   └── exportCsv.ts                # Formula-safe CSV export and UTC formatting
    └── components/
        ├── common/StateViews.tsx       # Skeletons, empty/error panels, confirmation dialog
        ├── layout/AppShell.tsx         # Responsive sidebar, top bar, search, role switcher
        └── views/
            ├── DashboardView.tsx       # Overview KPIs, 7-day trend chart, risk breakdown
            ├── EndpointsView.tsx       # Host inventory table and endpoint detail drawer
            ├── EventsView.tsx          # Multi-vendor normalized EDR/XDR/DLP events
            ├── IncidentsView.tsx       # Incident queue, creation modal, comments, workflow
            └── RoadmapPreviewViews.tsx # Preview screens for Phases 2–8 + Install Guide
```

## 2. Role Permission Matrix (Target Architecture)
| Capability | SST Super Admin | Organization Admin | Security Analyst | Read-only Auditor | Support Agent |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Manage all customer orgs & trials | Yes | No | No | No | Scoped Read |
| Manage own org settings & users | No | Yes | No | No | No |
| Triage events & update incidents | No | Yes | Yes | No | No |
| Read authorized reports & logs | Yes | Yes | Yes | Yes | Scoped Ticket Context |
| Trigger AI containment actions | No | With Confirmation | With Confirmation | No | No |

## 3. Data Flow Separation (Phase 1 vs Phase 2+)
In Phase 1, UI views call `cyberShieldService` (`src/services/dataService.ts`), which returns synthetic `DEMO` fixtures. Starting in Phase 2, `cyberShieldService` methods will invoke authenticated `/api/v1/*` endpoints backed by PostgreSQL with Row Level Security (`organization_id`) without changing view components.
