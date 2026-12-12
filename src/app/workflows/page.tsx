"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  Copy,
  Edit3,
  GitBranch,
  Layers,
  Plus,
  Power,
  Trash2,
  Workflow as WorkflowIcon,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { getPermissionsForRole } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatDate } from "@/lib/utils";
import type { WorkflowItem } from "@/types";

const createWorkflowSchema = z.object({
  name: z.string().min(3, "Workflow name must be at least 3 characters").max(80),
  description: z.string().min(10, "Provide a brief description (min 10 characters)").max(260),
  category: z.string().min(2, "Select a category"),
  status: z.enum(["Active", "Inactive"]),
});

type CreateWorkflowValues = z.infer<typeof createWorkflowSchema>;

const CATEGORIES = ["Claims", "Compliance", "Lending", "Procurement", "Underwriting", "Operations"];

export default function WorkflowsPage() {
  const router = useRouter();
  const workflows = useFlowDocsStore((s) => s.workflows);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const createWorkflow = useFlowDocsStore((s) => s.createWorkflow);
  const duplicateWorkflow = useFlowDocsStore((s) => s.duplicateWorkflow);
  const toggleWorkflowStatus = useFlowDocsStore((s) => s.toggleWorkflowStatus);
  const deleteWorkflow = useFlowDocsStore((s) => s.deleteWorkflow);

  const permissions = getPermissionsForRole(preferences.activeSimulatedRole);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkflowItem | null>(null);

  const form = useForm<CreateWorkflowValues>({
    resolver: zodResolver(createWorkflowSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "Compliance",
      status: "Active",
    },
  });

  const filteredWorkflows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workflows.filter((wf) => {
      if (statusFilter !== "all" && wf.status !== statusFilter) return false;
      if (categoryFilter !== "all" && wf.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        wf.name.toLowerCase().includes(q) ||
        wf.description.toLowerCase().includes(q) ||
        wf.category.toLowerCase().includes(q)
      );
    });
  }, [workflows, search, statusFilter, categoryFilter]);

  const activeCount = workflows.filter((w) => w.status === "Active").length;
  const totalProcessed = workflows.reduce((acc, w) => acc + w.documentsProcessed, 0);

  const onCreateSubmit = (values: CreateWorkflowValues) => {
    const created = createWorkflow(values);
    form.reset();
    setCreateOpen(false);
    router.push(`/workflows/builder?id=${created.id}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflows"
        subtitle="Design, automate, and govern enterprise document orchestration pipelines."
        badge={
          <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] tabular-nums">
            {activeCount} active · {totalProcessed.toLocaleString()} runs
          </span>
        }
        actions={
          <>
            <Link
              href="/workflows/builder"
              className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:bg-slate-50"
            >
              <GitBranch className="h-4 w-4 text-[#2563EB]" />
              Open Visual Builder
            </Link>
            <button
              type="button"
              disabled={!permissions.canEditWorkflows}
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Create Workflow
            </button>
          </>
        }
      />

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-[#E2E8F0] bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search workflows by name, category, or description..."
            className="w-full sm:w-80"
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: "All Statuses", value: "all", count: workflows.length },
              {
                label: "Active",
                value: "Active",
                count: workflows.filter((w) => w.status === "Active").length,
              },
              {
                label: "Inactive",
                value: "Inactive",
                count: workflows.filter((w) => w.status === "Inactive").length,
              },
            ]}
          />
          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { label: "All Categories", value: "all" },
              ...Array.from(new Set(workflows.map((w) => w.category))).map((cat) => ({
                label: cat,
                value: cat,
              })),
            ]}
          />
        </div>
      </div>

      {/* Workflow Cards Grid */}
      {filteredWorkflows.length === 0 ? (
        <EmptyState
          icon={<WorkflowIcon className="h-6 w-6" />}
          title="No workflows match your criteria"
          description="Try clearing your filters or create a new automated workflow in the visual builder."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setCategoryFilter("all");
              }}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredWorkflows.map((wf) => (
            <div
              key={wf.id}
              className="group flex flex-col justify-between rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#BFDBFE] hover:shadow-card-hover"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
                      <WorkflowIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/workflows/builder?id=${wf.id}`}
                          className="truncate text-base font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]"
                        >
                          {wf.name}
                        </Link>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#475569]">
                          {wf.version}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {wf.category} · Modified {formatDate(wf.lastModified, preferences.dateFormat)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={wf.status} />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#475569]">{wf.description}</p>

                {/* Metrics Strip */}
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div>
                    <p className="flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                      <Layers className="h-3 w-3 text-[#2563EB]" />
                      Stages
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A] tabular-nums">
                      {wf.nodes.length} nodes
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                      <Activity className="h-3 w-3 text-[#2563EB]" />
                      Processed
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0F172A] tabular-nums">
                      {wf.documentsProcessed.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#64748B]">Success Rate</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#16A34A] tabular-nums">
                      {wf.successRate}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                <Link
                  href={`/workflows/builder?id=${wf.id}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-[#DBEAFE]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit in Visual Builder
                </Link>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!permissions.canEditWorkflows}
                    onClick={() => duplicateWorkflow(wf.id)}
                    title="Duplicate workflow"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-45"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate
                  </button>

                  <button
                    type="button"
                    disabled={!permissions.canEditWorkflows}
                    onClick={() => toggleWorkflowStatus(wf.id)}
                    title={wf.status === "Active" ? "Deactivate workflow" : "Activate workflow"}
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:opacity-45",
                      wf.status === "Active"
                        ? "border-amber-200 bg-amber-50 text-[#B45309] hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-[#16A34A] hover:bg-emerald-100"
                    )}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {wf.status === "Active" ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    disabled={!permissions.canEditWorkflows}
                    onClick={() => setDeleteTarget(wf)}
                    title="Delete workflow"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#EF4444] disabled:opacity-45"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Workflow Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Workflow"
        description="Define the workflow metadata, then customize stages and conditional logic in the visual canvas."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-workflow-form"
              className="rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
            >
              Create & Open Builder
            </button>
          </>
        }
      >
        <form
          id="create-workflow-form"
          onSubmit={form.handleSubmit(onCreateSubmit)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Workflow Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Commercial Mortgage Underwriting"
              {...form.register("name")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-[#EF4444]">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Category</label>
              <select
                {...form.register("category")}
                className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                Initial Status
              </label>
              <select
                {...form.register("status")}
                className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive (Draft)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Description *
            </label>
            <textarea
              rows={3}
              placeholder="Describe document intake, validation rules, and approval routing..."
              {...form.register("description")}
              className="w-full rounded-control border border-[#E2E8F0] p-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-[#EF4444]">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteWorkflow(deleteTarget.id);
        }}
        title={`Delete "${deleteTarget?.name ?? ""}"?`}
        description="This permanently removes the workflow definition and its node graph from your workspace. Existing processed documents remain archived."
        confirmLabel="Delete Workflow"
        variant="danger"
      />
    </div>
  );
}
