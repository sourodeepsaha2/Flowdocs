# FlowDocs — Enterprise Document Orchestration Platform

**FlowDocs** is a production-quality B2B SaaS frontend for enterprise document orchestration, automated validation, approval workflows, visual workflow creation, analytics, and immutable audit tracking.

Designed with a refined blue-and-white enterprise aesthetic inspired by Linear, Stripe, Ramp, and Vercel.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (Strict)
- **Styling:** Tailwind CSS + Inter Typography
- **State & Persistence:** Zustand with `localStorage` persistence
- **Visual Workflow Editor:** `@xyflow/react`
- **Analytics & Charts:** Recharts
- **Forms & Validation:** React Hook Form + Zod
- **Icons:** Lucide React

## Features & Routes

| Route | Module | Highlights |
| --- | --- | --- |
| `/dashboard` | Executive Overview | Dynamic KPI cards, live SLA compliance indicator, Recharts area/donut/bar charts, Recent Activity table with filters, Pending Approvals queue, CSV report export |
| `/documents` | Document Management | Multi-file upload modal with validation & simulated progress, search/status/type/date filters, sorting, table & grid toggle, pagination, bulk actions, PDF download |
| `/documents/[id]` | Document Workspace | Interactive PDF preview (local uploaded files & multi-page simulated sheets), automated validation checks, inline reviewer reassignment, approval history, Zod-validated comments, activity timeline |
| `/approvals` | Approval Queue | Status tabs (`All`, `Pending`, `Approved`, `Rejected`), priority & SLA urgency indicators, multi-select batch approval, request changes, mandatory rejection reason modal |
| `/workflows` | Workflow Directory | Pre-built enterprise pipelines with create, edit, duplicate, activate/deactivate, delete confirmation, and filters |
| `/workflows/builder` | Visual Workflow Builder | `@xyflow/react` dot-grid canvas, 8 drag-and-drop custom node types, True/False conditional branches, right-side Node Inspector, Undo/Redo, Auto-Layout organizer, JSON schema export, MiniMap, Save, Publish, and live animated Test Workflow simulation |
| `/audit-logs` | Audit Trail | Append-only chronological compliance ledger with quick category pills, event/user/date filters, expandable raw JSON payload inspection, document/workflow deep links, and CSV export |
| `/analytics` | Analytics Dashboard | Date-range reactive charts for processing volume, turnaround vs. SLA, department breakdown, rejection root causes, and workflow efficiency |
| `/team` | Team & Roles | Member directory, Invite Member modal, role management, role capabilities matrix, and simulated client-side role switcher |
| `/settings` | Preferences | Persisted workspace, profile, notification, and appearance preferences with demo data reset |
| `/help` | Help & Support | Searchable documentation, interactive FAQs, service status overview, and support ticket modal |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```
