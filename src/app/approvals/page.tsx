"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { getPermissionsForRole } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatDate } from "@/lib/utils";
import type { DocumentItem, PriorityLevel } from "@/types";

type ApprovalTab = "all" | "pending" | "approved" | "rejected";

const reasonSchema = z.object({
  reason: z
    .string()
    .min(8, "A detailed reason (at least 8 characters) is mandatory for audit compliance.")
    .max(600),
});

const commentSchema = z.object({
  comment: z.string().min(2, "Please enter a reviewer note.").max(600),
});

type ReasonFormValues = z.infer<typeof reasonSchema>;
type CommentFormValues = z.infer<typeof commentSchema>;

function getDueStatus(dueDateIso: string, status: string) {
  if (status === "Approved" || status === "Rejected") {
    return { label: "Completed", tone: "text-[#64748B] bg-slate-100" };
  }
  const now = new Date("2026-12-12T16:45:00+05:30").getTime();
  const due = new Date(dueDateIso).getTime();
  const hoursLeft = (due - now) / (1000 * 60 * 60);

  if (hoursLeft < 0) return { label: "Overdue", tone: "text-[#DC2626] bg-red-50" };
  if (hoursLeft <= 36) return { label: "Due Soon", tone: "text-[#B45309] bg-amber-50" };
  return { label: "On Track", tone: "text-[#16A34A] bg-emerald-50" };
}

export default function ApprovalsPage() {
  const documents = useFlowDocsStore((s) => s.documents);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const updateDocumentStatus = useFlowDocsStore((s) => s.updateDocumentStatus);
  const addDocumentComment = useFlowDocsStore((s) => s.addDocumentComment);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const permissions = getPermissionsForRole(preferences.activeSimulatedRole);

  const [activeTab, setActiveTab] = useState<ApprovalTab>("pending");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [reviewerFilter, setReviewerFilter] = useState("all");

  const [actionModal, setActionModal] = useState<{
    mode: "reject" | "changes";
    doc: DocumentItem;
  } | null>(null);
  const [commentModalDoc, setCommentModalDoc] = useState<DocumentItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const reasonForm = useForm<ReasonFormValues>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: "" },
  });

  const commentForm = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { comment: "" },
  });

  const reviewers = useMemo(
    () => Array.from(new Set(documents.map((d) => d.assignedReviewerName))).sort(),
    [documents]
  );

  const counts = useMemo(
    () => ({
      all: documents.length,
      pending: documents.filter((d) => d.status === "Pending Approval").length,
      approved: documents.filter((d) => d.status === "Approved").length,
      rejected: documents.filter((d) => d.status === "Rejected").length,
    }),
    [documents]
  );

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (activeTab === "pending" && doc.status !== "Pending Approval") return false;
      if (activeTab === "approved" && doc.status !== "Approved") return false;
      if (activeTab === "rejected" && doc.status !== "Rejected") return false;

      if (priorityFilter !== "all" && doc.priority !== priorityFilter) return false;
      if (reviewerFilter !== "all" && doc.assignedReviewerName !== reviewerFilter) return false;

      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.id.toLowerCase().includes(q) ||
        doc.assignedReviewerName.toLowerCase().includes(q) ||
        doc.ownerName.toLowerCase().includes(q) ||
        doc.workflowName.toLowerCase().includes(q)
      );
    });
  }, [documents, activeTab, search, priorityFilter, reviewerFilter]);

  const urgentSlaCount = useMemo(
    () =>
      documents.filter((d) => {
        if (d.status !== "Pending Approval") return false;
        const due = getDueStatus(d.dueDate, d.status);
        return due.label === "Overdue" || due.label === "Due Soon";
      }).length,
    [documents]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = () => {
    if (!permissions.canApproveDocuments) {
      addToast(
        "Approval restricted",
        `Role "${preferences.activeSimulatedRole}" cannot approve documents.`,
        "warning"
      );
      return;
    }
    selectedIds.forEach((id) =>
      updateDocumentStatus(id, "Approved", { stageName: "Bulk Queue Approval" })
    );
    setSelectedIds([]);
  };

  const handleApprove = (doc: DocumentItem) => {
    if (!permissions.canApproveDocuments) {
      addToast(
        "Approval restricted",
        `Current simulated role "${preferences.activeSimulatedRole}" cannot approve documents. Switch role in Team & Roles.`,
        "warning"
      );
      return;
    }
    updateDocumentStatus(doc.id, "Approved", {
      stageName: "Approval Queue Sign-Off",
    });
  };

  const handleReasonSubmit = (values: ReasonFormValues) => {
    if (!actionModal) return;
    if (actionModal.mode === "reject") {
      updateDocumentStatus(actionModal.doc.id, "Rejected", {
        reason: values.reason,
        stageName: "Approval Queue Rejection",
      });
    } else {
      updateDocumentStatus(actionModal.doc.id, "Draft", {
        reason: values.reason,
        stageName: "Changes Requested",
        isRequestChanges: true,
      });
    }
    reasonForm.reset();
    setActionModal(null);
  };

  const handleCommentSubmit = (values: CommentFormValues) => {
    if (!commentModalDoc) return;
    addDocumentComment(commentModalDoc.id, values.comment.trim());
    commentForm.reset();
    setCommentModalDoc(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        subtitle="Review, authorize, and govern documents awaiting enterprise sign-off."
        badge={
          !permissions.canApproveDocuments ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#B45309]">
              <AlertCircle className="h-3.5 w-3.5" />
              Read-only ({preferences.activeSimulatedRole})
            </span>
          ) : urgentSlaCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#B45309]">
              <CalendarClock className="h-3.5 w-3.5" />
              {urgentSlaCount} approaching SLA deadline
            </span>
          ) : undefined
        }
      />

      {/* Overview Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending in Queue"
          value={counts.pending}
          change="-8.5%"
          comparison="vs. last week"
          trend="down"
          invertTrendColor
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          title="Approved Decisions"
          value={counts.approved}
          change="+16.2%"
          comparison="this cycle"
          trend="up"
          icon={<FileCheck2 className="h-5 w-5" />}
        />
        <StatCard
          title="Rejected Items"
          value={counts.rejected}
          change="-12.0%"
          comparison="vs. previous month"
          trend="down"
          invertTrendColor
          icon={<XCircle className="h-5 w-5" />}
        />
        <StatCard
          title="Avg. Turnaround Time"
          value="2.8 hrs"
          change="-18.4%"
          comparison="target SLA: 4.0 hrs"
          trend="down"
          invertTrendColor
          icon={<ShieldCheck className="h-5 w-5" />}
        />
      </section>

      {/* Tabs + Filters */}
      <div className="rounded-card border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] px-4 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "all", label: "All", count: counts.all },
                { id: "pending", label: "Pending", count: counts.pending },
                { id: "approved", label: "Approved", count: counts.approved },
                { id: "rejected", label: "Rejected", count: counts.rejected },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center gap-2 whitespace-nowrap px-4 pb-3 pt-1 text-sm font-medium transition-colors",
                  activeTab === tab.id
                    ? "text-[#2563EB]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                    activeTab === tab.id
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "bg-slate-100 text-[#64748B]"
                  )}
                >
                  {tab.count}
                </span>
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB]" />
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-3">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search queue..."
              className="w-full sm:w-56"
            />
            <FilterDropdown
              label="Priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { label: "All Priorities", value: "all" },
                ...(["Critical", "High", "Medium", "Low"] as PriorityLevel[]).map((p) => ({
                  label: p,
                  value: p,
                })),
              ]}
            />
            <FilterDropdown
              label="Reviewer"
              value={reviewerFilter}
              onChange={setReviewerFilter}
              options={[
                { label: "All Reviewers", value: "all" },
                ...reviewers.map((r) => ({ label: r, value: r })),
              ]}
            />
          </div>
        </div>

        {/* Bulk Approval Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFDBFE] bg-[#EFF6FF] px-5 py-2.5">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {selectedIds.length} document{selectedIds.length === 1 ? "" : "s"} selected for batch
              sign-off
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!permissions.canApproveDocuments}
                onClick={handleBulkApprove}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-45"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve All ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Queue List */}
        {filteredQueue.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="No items in this approval view"
              description="Adjust your filters or switch tabs to inspect other review stages."
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredQueue.map((doc) => {
              const due = getDueStatus(doc.dueDate, doc.status);
              const isSelected = selectedIds.includes(doc.id);
              const canSelect = doc.status !== "Approved";
              return (
                <div
                  key={doc.id}
                  className={cn(
                    "flex flex-col gap-4 p-5 transition-colors lg:flex-row lg:items-center lg:justify-between",
                    isSelected ? "bg-[#EFF6FF]/45" : "hover:bg-[#F8FAFC]/80"
                  )}
                >
                  {/* Left: Document & Context */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {canSelect && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(doc.id)}
                        aria-label={`Select ${doc.name} for batch approval`}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="text-base font-semibold text-[#0F172A] transition-colors hover:text-[#2563EB]"
                      >
                        {doc.name}
                      </Link>
                      <span className="font-mono text-xs text-[#64748B]">{doc.id}</span>
                      <StatusBadge status={doc.status} />
                      <StatusBadge status={doc.priority} showDot={false} />
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                      {doc.summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#475569]">
                      <span className="flex items-center gap-1.5">
                        <UserAvatar name={doc.assignedReviewerName} size="xs" />
                        <span>
                          Reviewer:{" "}
                          <strong className="font-medium text-[#0F172A]">
                            {doc.assignedReviewerName}
                          </strong>
                        </span>
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-[#64748B]" />
                        Due {formatDate(doc.dueDate, preferences.dateFormat)}
                        <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", due.tone)}>
                          {due.label}
                        </span>
                      </span>

                      <span className="flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                        Score <strong className="text-[#0F172A]">{doc.validationScore}%</strong>
                      </span>

                      <span className="text-[#64748B]">
                        Pipeline: <span className="font-medium text-[#334155]">{doc.workflowName}</span>
                      </span>
                    </div>
                  </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        commentForm.reset();
                        setCommentModalDoc(doc);
                      }}
                      title="Add reviewer comment"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Comment ({doc.comments.length})
                    </button>

                    <Link
                      href={`/documents/${doc.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-slate-50"
                    >
                      Inspect
                      <ExternalLink className="h-3 w-3" />
                    </Link>

                    {doc.status !== "Approved" && (
                      <>
                        <button
                          type="button"
                          disabled={!permissions.canApproveDocuments}
                          onClick={() => {
                            reasonForm.reset();
                            setActionModal({ mode: "changes", doc });
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-medium text-[#B45309] transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Changes
                        </button>
                        <button
                          type="button"
                          disabled={!permissions.canApproveDocuments}
                          onClick={() => {
                            reasonForm.reset();
                            setActionModal({ mode: "reject", doc });
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-medium text-[#EF4444] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={!permissions.canApproveDocuments}
                          onClick={() => handleApprove(doc)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#16A34A] px-3 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject / Request Changes Modal */}
      <Modal
        open={actionModal !== null}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.mode === "reject"
            ? `Reject "${actionModal.doc.name}"`
            : `Request Changes on "${actionModal?.doc.name ?? ""}"`
        }
        description={
          actionModal?.mode === "reject"
            ? "Rejections require a mandatory reason logged permanently to the enterprise audit trail."
            : "Explain what revisions are needed so the document owner can resubmit."
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActionModal(null)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="approval-reason-form"
              className={cn(
                "rounded-control px-4 py-2 text-sm font-medium text-white shadow-sm",
                actionModal?.mode === "reject"
                  ? "bg-[#EF4444] hover:bg-red-600"
                  : "bg-[#F59E0B] hover:bg-amber-600"
              )}
            >
              {actionModal?.mode === "reject" ? "Reject Document" : "Request Changes"}
            </button>
          </>
        }
      >
        <form
          id="approval-reason-form"
          onSubmit={reasonForm.handleSubmit(handleReasonSubmit)}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold text-[#334155]">
            {actionModal?.mode === "reject" ? "Mandatory Rejection Reason *" : "Revision Notes *"}
          </label>
          <textarea
            rows={4}
            placeholder={
              actionModal?.mode === "reject"
                ? "Provide specific compliance, schema, or authorization failure details..."
                : "Describe the missing schedules or signature corrections required..."
            }
            {...reasonForm.register("reason")}
            className="w-full rounded-control border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {reasonForm.formState.errors.reason && (
            <p className="text-xs text-[#EF4444]">
              {reasonForm.formState.errors.reason.message}
            </p>
          )}
        </form>
      </Modal>

      {/* Add Reviewer Comment Modal */}
      <Modal
        open={commentModalDoc !== null}
        onClose={() => setCommentModalDoc(null)}
        title={`Reviewer Comment — ${commentModalDoc?.name ?? ""}`}
        description="Comments are immediately visible in the document workspace and logged in the audit timeline."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCommentModalDoc(null)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="approval-comment-form"
              className="rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
            >
              Add Comment
            </button>
          </>
        }
      >
        <form
          id="approval-comment-form"
          onSubmit={commentForm.handleSubmit(handleCommentSubmit)}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold text-[#334155]">Reviewer Note *</label>
          <textarea
            rows={4}
            placeholder="Share underwriting observations, verification references, or follow-up questions..."
            {...commentForm.register("comment")}
            className="w-full rounded-control border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {commentForm.formState.errors.comment && (
            <p className="text-xs text-[#EF4444]">
              {commentForm.formState.errors.comment.message}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}
