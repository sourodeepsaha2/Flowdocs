"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  FileX2,
  MoreHorizontal,
  Workflow,
  XCircle,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { ANALYTICS_DATASETS } from "@/data/mockData";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { SearchInput } from "@/components/ui/SearchInput";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { cn, downloadDocumentFile, exportToCsv, formatRelativeTime } from "@/lib/utils";
import type { DateRangePreset, DocumentStatus } from "@/types";

const STATUS_FILTER_OPTIONS: ("All" | DocumentStatus)[] = [
  "All",
  "Pending Approval",
  "Approved",
  "Processing",
  "Rejected",
  "Draft",
];

export default function DashboardPage() {
  const router = useRouter();
  const documents = useFlowDocsStore((s) => s.documents);
  const workflows = useFlowDocsStore((s) => s.workflows);
  const auditLogs = useFlowDocsStore((s) => s.auditLogs);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const baseTotalDocuments = useFlowDocsStore((s) => s.baseTotalDocuments);
  const basePendingApprovals = useFlowDocsStore((s) => s.basePendingApprovals);
  const baseApprovedThisMonth = useFlowDocsStore((s) => s.baseApprovedThisMonth);
  const baseRejectedDocuments = useFlowDocsStore((s) => s.baseRejectedDocuments);
  const updateDocumentStatus = useFlowDocsStore((s) => s.updateDocumentStatus);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const [dateRange, setDateRange] = useState<DateRangePreset>("30d");
  const [activitySearch, setActivitySearch] = useState("");
  const [activityStatus, setActivityStatus] = useState<"All" | DocumentStatus>("All");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const firstName = preferences.profileName.split(" ")[0] || "Alex";
  const rangeData = ANALYTICS_DATASETS[dateRange];

  // Dynamic KPIs anchored to the specified enterprise totals
  const totalDocuments = baseTotalDocuments + documents.length;
  const pendingApprovals =
    basePendingApprovals + documents.filter((d) => d.status === "Pending Approval").length;
  const approvedThisMonth =
    baseApprovedThisMonth + documents.filter((d) => d.status === "Approved").length;
  const rejectedDocuments =
    baseRejectedDocuments + documents.filter((d) => d.status === "Rejected").length;

  const approvalDistribution = useMemo(
    () => [
      { name: "Approved", value: approvedThisMonth, color: "#2563EB" },
      { name: "Pending Approval", value: pendingApprovals, color: "#3B82F6" },
      { name: "In Review / Processing", value: 112, color: "#93C5FD" },
      { name: "Rejected", value: rejectedDocuments, color: "#EF4444" },
    ],
    [approvedThisMonth, pendingApprovals, rejectedDocuments]
  );

  const workflowPerfData = useMemo(
    () =>
      workflows.slice(0, 5).map((wf) => ({
        name: wf.name.split(" ").slice(0, 2).join(" "),
        fullName: wf.name,
        processed: wf.documentsProcessed,
        successRate: wf.successRate,
      })),
    [workflows]
  );

  const filteredRecentDocs = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (activityStatus !== "All" && doc.status !== activityStatus) return false;
        if (!q) return true;
        return (
          doc.name.toLowerCase().includes(q) ||
          doc.id.toLowerCase().includes(q) ||
          doc.ownerName.toLowerCase().includes(q) ||
          doc.type.toLowerCase().includes(q)
        );
      })
      .slice(0, 7);
  }, [documents, activitySearch, activityStatus]);

  const pendingQueuePreview = useMemo(
    () => documents.filter((d) => d.status === "Pending Approval").slice(0, 4),
    [documents]
  );

  const handleExportReport = () => {
    exportToCsv(
      `flowdocs-executive-report-${dateRange}.csv`,
      ["Document ID", "Document Name", "Type", "Owner", "Status", "Priority", "Validation Score", "Workflow"],
      documents.map((d) => [
        d.id,
        d.name,
        d.type,
        d.ownerName,
        d.status,
        d.priority,
        `${d.validationScore}%`,
        d.workflowName,
      ])
    );
    addToast(
      "Report exported",
      `Downloaded executive summary CSV for the ${dateRange} window.`,
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good morning, ${firstName}`}
        subtitle="Here's what's happening across your document operations."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-[#16A34A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
            99.4% SLA Compliance
          </span>
        }
        actions={
          <>
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <Link
              href="/workflows/builder"
              className="hidden sm:inline-flex h-9 items-center gap-2 rounded-control border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 text-sm font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
            >
              <Workflow className="h-4 w-4" />
              Workflow Builder
            </Link>
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-[#2563EB]" />
              Export Report
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Documents"
          value={totalDocuments}
          change="+12.4%"
          comparison="vs. previous month"
          trend="up"
          icon={<FileText className="h-5 w-5" />}
        />
        <StatCard
          title="Pending Approvals"
          value={pendingApprovals}
          change="-6.2%"
          comparison="vs. previous month"
          trend="down"
          invertTrendColor
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          title="Approved This Month"
          value={approvedThisMonth}
          change="+18.7%"
          comparison="vs. previous month"
          trend="up"
          icon={<FileCheck2 className="h-5 w-5" />}
        />
        <StatCard
          title="Rejected Documents"
          value={rejectedDocuments}
          change="-11.9%"
          comparison="vs. previous month"
          trend="down"
          invertTrendColor
          icon={<FileX2 className="h-5 w-5" />}
        />
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Document Processing Overview — Area Chart */}
        <div className="xl:col-span-8 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Document Processing Overview
              </h2>
              <p className="text-xs text-[#64748B]">
                Processed vs. approved document volume across active pipelines
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#475569]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                Processed
              </span>
              <span className="flex items-center gap-1.5 text-[#475569]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                Approved
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={rangeData.processingTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="processedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="period"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "10px",
                    boxShadow: "0 10px 25px -5px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="processed"
                  name="Processed"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="url(#processedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="approved"
                  name="Approved"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#approvedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Approval Distribution — Donut Chart */}
        <div className="xl:col-span-4 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Approval Distribution</h2>
            <p className="text-xs text-[#64748B]">Current breakdown of document lifecycle states</p>
          </div>

          <div className="relative my-2 h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={approvalDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {approvalDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[#0F172A] tabular-nums">97.2%</span>
              <span className="text-[11px] text-[#64748B]">Approval Rate</span>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
            {approvalDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#475569]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Performance + Pending Approvals Preview */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Workflow Performance — Bar Chart */}
        <div className="xl:col-span-7 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Workflow Performance</h2>
              <p className="text-xs text-[#64748B]">
                Total documents orchestrated by active automation workflow
              </p>
            </div>
            <Link
              href="/workflows"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Manage workflows
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={workflowPerfData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barSize={32}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: "#F8FAFC" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="processed"
                  name="Documents Processed"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pending Approvals Preview */}
        <div className="xl:col-span-5 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Pending Approvals Queue</h2>
              <p className="text-xs text-[#64748B]">Items requiring immediate reviewer sign-off</p>
            </div>
            <Link
              href="/approvals"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              View queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[#E2E8F0]">
            {pendingQueuePreview.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#16A34A]" />
                <p className="mt-2 text-sm font-medium text-[#0F172A]">All caught up!</p>
                <p className="text-xs text-[#64748B]">No documents pending approval.</p>
              </div>
            ) : (
              pendingQueuePreview.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="truncate text-sm font-medium text-[#0F172A] hover:text-[#2563EB]"
                      >
                        {doc.name}
                      </Link>
                      <StatusBadge status={doc.priority} showDot={false} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">
                      {doc.id} · {doc.ownerName} · Score {doc.validationScore}%
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateDocumentStatus(doc.id, "Approved", {
                          stageName: "Quick Dashboard Approval",
                        })
                      }
                      title="Approve document"
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-[#16A34A] transition-colors hover:bg-emerald-100"
                    >
                      Approve
                    </button>
                    <Link
                      href={`/documents/${doc.id}`}
                      title="Inspect details"
                      className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Recent Activity Table */}
      <section className="rounded-card border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Recent Document Activity</h2>
            <p className="text-xs text-[#64748B]">
              Real-time status of documents moving through orchestration workflows
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={activitySearch}
              onChange={setActivitySearch}
              placeholder="Filter activity..."
              className="w-full sm:w-56"
            />
            <div className="flex flex-wrap items-center gap-1 rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              {STATUS_FILTER_OPTIONS.slice(0, 5).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setActivityStatus(status)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    activityStatus === status
                      ? "bg-white text-[#2563EB] shadow-sm"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  )}
                >
                  {status === "Pending Approval" ? "Pending" : status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Document
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Document ID
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Owner
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Status
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Last Updated
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredRecentDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    No documents match your active filter.
                  </td>
                </tr>
              ) : (
                filteredRecentDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => router.push(`/documents/${doc.id}`)}
                    className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#0F172A]">{doc.name}</p>
                          <p className="truncate text-xs text-[#64748B]">{doc.workflowName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#475569]">
                      {doc.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <UserAvatar name={doc.ownerName} size="xs" />
                        <span className="text-sm text-[#334155]">{doc.ownerName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={doc.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums">
                      {formatRelativeTime(doc.updatedAt)}
                    </td>
                    <td
                      className="relative px-5 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(openMenuId === doc.id ? null : doc.id)}
                        aria-label="Document actions"
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {openMenuId === doc.id && (
                        <div className="absolute right-5 z-30 mt-1 w-44 rounded-card border border-[#E2E8F0] bg-white p-1.5 text-left shadow-dropdown">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              router.push(`/documents/${doc.id}`);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-[#2563EB]" />
                            Open Workspace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              downloadDocumentFile(doc);
                              addToast("Download started", `Downloading ${doc.name}`, "info");
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50"
                          >
                            <Download className="h-3.5 w-3.5 text-[#64748B]" />
                            Download PDF
                          </button>
                          {doc.status !== "Approved" && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                updateDocumentStatus(doc.id, "Approved");
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#16A34A] hover:bg-emerald-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Quick Approve
                            </button>
                          )}
                          {doc.status !== "Rejected" && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                updateDocumentStatus(doc.id, "Rejected", {
                                  reason: "Flagged during executive dashboard review.",
                                });
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Mark Rejected
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Row: Most Active Workflows + Recent Audit Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Most Active Workflows</h2>
              <p className="text-xs text-[#64748B]">Top automation pipelines by throughput</p>
            </div>
            <Link
              href="/workflows/builder"
              className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Open Builder
            </Link>
          </div>

          <div className="space-y-3">
            {workflows.slice(0, 4).map((wf) => (
              <Link
                key={wf.id}
                href={`/workflows/builder?id=${wf.id}`}
                className="flex items-center justify-between gap-3 rounded-control border border-[#E2E8F0] p-3.5 transition-all hover:border-[#BFDBFE] hover:bg-[#EFF6FF]/35"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                    <Workflow className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{wf.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {wf.stages} stages · {wf.documentsProcessed.toLocaleString()} docs
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-[#16A34A] tabular-nums">
                    {wf.successRate}%
                  </p>
                  <p className="text-[11px] text-[#64748B]">Success</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Recent Audit Activity</h2>
              <p className="text-xs text-[#64748B]">
                Immutable compliance ledger across workspace events
              </p>
            </div>
            <Link
              href="/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Full audit trail
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ActivityTimeline entries={auditLogs.slice(0, 4)} compact />
        </div>
      </section>
    </div>
  );
}
