"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  Clock,
  Download,
  FileBarChart2,
  Gauge,
  TrendingDown,
} from "lucide-react";
import { ANALYTICS_DATASETS } from "@/data/mockData";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { exportToCsv } from "@/lib/utils";
import type { DateRangePreset } from "@/types";

export default function AnalyticsPage() {
  const workflows = useFlowDocsStore((s) => s.workflows);
  const addToast = useFlowDocsStore((s) => s.addToast);
  const [dateRange, setDateRange] = useState<DateRangePreset>("30d");

  const dataset = ANALYTICS_DATASETS[dateRange];

  const handleExportAnalytics = () => {
    exportToCsv(
      `flowdocs-analytics-${dateRange}.csv`,
      ["Period", "Processed", "Approved", "Rejected"],
      dataset.processingTrend.map((row) => [row.period, row.processed, row.approved, row.rejected])
    );
    addToast("Analytics exported", `Exported ${dateRange} processing trends CSV.`, "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Operational throughput, approval turnaround SLAs, rejection insights, and department benchmarks."
        actions={
          <>
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <button
              type="button"
              onClick={handleExportAnalytics}
              className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-[#2563EB]" />
              Export CSV
            </button>
          </>
        }
      />

      {/* Analytics KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Processing Volume"
          value={dataset.kpis.volume}
          change={dataset.kpis.volumeChange}
          comparison="vs. prior period"
          trend="up"
          icon={<FileBarChart2 className="h-5 w-5" />}
        />
        <StatCard
          title="Approval Turnaround"
          value={`${dataset.kpis.turnaroundHours} hrs`}
          change={dataset.kpis.turnaroundChange}
          comparison="target SLA: 4.0 hrs"
          trend="down"
          invertTrendColor
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          title="Rejection Rate"
          value={`${dataset.kpis.rejectionRate}%`}
          change={dataset.kpis.rejectionChange}
          comparison="vs. prior period"
          trend="down"
          invertTrendColor
          icon={<TrendingDown className="h-5 w-5" />}
        />
        <StatCard
          title="Workflow Efficiency"
          value={`${dataset.kpis.efficiency}%`}
          change={dataset.kpis.efficiencyChange}
          comparison="straight-through rate"
          trend="up"
          icon={<Gauge className="h-5 w-5" />}
        />
      </section>

      {/* Processing Volume + Turnaround Time */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Performance Trends & Processing Volume
              </h2>
              <p className="text-xs text-[#64748B]">
                Total ingested documents versus approved completions over time
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Processed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Approved
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dataset.processingTrend}
                margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="analyticsVol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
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
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="processed"
                  name="Processed"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="url(#analyticsVol)"
                />
                <Area
                  type="monotone"
                  dataKey="approved"
                  name="Approved"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Approval Turnaround Time (Hours)
            </h2>
            <p className="text-xs text-[#64748B]">
              Mean time from upload to final decision vs. 4.0h enterprise SLA
            </p>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dataset.turnaroundTrend}
                margin={{ top: 12, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="period"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 6]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={4}
                  stroke="#F59E0B"
                  strokeDasharray="4 4"
                  label={{ value: "SLA 4.0h", position: "insideTopRight", fill: "#B45309", fontSize: 11 }}
                />
                <Line
                  type="monotone"
                  dataKey="avgHours"
                  name="Avg Hours"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#2563EB", strokeWidth: 2, stroke: "#FFFFFF" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Department-wise Processing + Rejection Breakdown */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Department-wise Processing</h2>
            <p className="text-xs text-[#64748B]">
              Document volume processed vs. approved across business units
            </p>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dataset.departmentBreakdown}
                margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="department"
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
                <Bar dataKey="processed" name="Processed" fill="#2563EB" radius={[5, 5, 0, 0]} />
                <Bar dataKey="approved" name="Approved" fill="#93C5FD" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Rejection Root Causes</h2>
            <p className="text-xs text-[#64748B]">
              Primary compliance and validation triggers for rejected files
            </p>
          </div>

          <div className="space-y-4">
            {dataset.rejectionReasons.map((item) => (
              <div key={item.reason} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A]">{item.reason}</span>
                  <span className="text-[#64748B] tabular-nums">
                    <strong className="text-[#0F172A]">{item.count}</strong> ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#3B82F6]"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Efficiency Benchmark Table */}
      <section className="overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-[#0F172A]">Workflow Efficiency Matrix</h2>
          </div>
          <span className="text-xs text-[#64748B]">{workflows.length} pipelines monitored</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Workflow
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Category
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Processed
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Avg. Turnaround
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Efficiency Rate
                </th>
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {workflows.map((wf) => (
                <tr key={wf.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5 text-sm font-semibold text-[#0F172A]">{wf.name}</td>
                  <td className="px-4 py-3.5 text-xs text-[#475569]">{wf.category}</td>
                  <td className="px-4 py-3.5 text-sm font-medium text-[#0F172A] tabular-nums">
                    {wf.documentsProcessed.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#475569] tabular-nums">
                    {wf.avgTurnaroundHours} hrs
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#16A34A]"
                          style={{ width: `${wf.successRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#16A34A] tabular-nums">
                        {wf.successRate}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={wf.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
