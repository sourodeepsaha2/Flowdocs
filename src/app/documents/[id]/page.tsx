"use client";

import React, { use, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Hash,
  MapPin,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Tag,
  Workflow,
  XCircle,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { getPermissionsForRole } from "@/lib/permissions";
import { PdfPreviewPanel } from "@/components/documents/PdfPreviewPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, downloadDocumentFile, formatDate, formatDateTime, formatFileSize } from "@/lib/utils";

const commentSchema = z.object({
  content: z.string().min(2, "Please enter a comment before posting.").max(1000),
});

const decisionReasonSchema = z.object({
  reason: z
    .string()
    .min(8, "Please provide a clear reason (at least 8 characters) for audit compliance.")
    .max(600),
});

type CommentFormValues = z.infer<typeof commentSchema>;
type DecisionReasonValues = z.infer<typeof decisionReasonSchema>;

type DetailTab = "validation" | "approvals" | "comments" | "activity";

export default function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const documents = useFlowDocsStore((s) => s.documents);
  const teamMembers = useFlowDocsStore((s) => s.teamMembers);
  const auditLogs = useFlowDocsStore((s) => s.auditLogs);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const updateDocumentStatus = useFlowDocsStore((s) => s.updateDocumentStatus);
  const addDocumentComment = useFlowDocsStore((s) => s.addDocumentComment);
  const rerunDocumentValidation = useFlowDocsStore((s) => s.rerunDocumentValidation);
  const assignDocumentReviewer = useFlowDocsStore((s) => s.assignDocumentReviewer);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const permissions = getPermissionsForRole(preferences.activeSimulatedRole);
  const doc = documents.find((d) => d.id === id);

  const [activeTab, setActiveTab] = useState<DetailTab>("validation");
  const [decisionModal, setDecisionModal] = useState<"reject" | "changes" | null>(null);
  const [validating, setValidating] = useState(false);

  const commentForm = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
  });

  const decisionForm = useForm<DecisionReasonValues>({
    resolver: zodResolver(decisionReasonSchema),
    defaultValues: { reason: "" },
  });

  const docAuditEntries = useMemo(
    () => auditLogs.filter((entry) => entry.documentId === id),
    [auditLogs, id]
  );

  if (!doc) {
    return (
      <div className="space-y-6">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Documents
        </Link>
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Document not found"
          description={`We could not locate a document with ID "${id}". It may have been deleted or archived.`}
          action={
            <Link
              href="/documents"
              className="rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
            >
              Return to Documents
            </Link>
          }
        />
      </div>
    );
  }

  const handleApprove = () => {
    if (!permissions.canApproveDocuments) {
      addToast(
        "Action restricted",
        `Role "${preferences.activeSimulatedRole}" does not have approval privileges (simulated UI rule).`,
        "warning"
      );
      return;
    }
    updateDocumentStatus(doc.id, "Approved", {
      stageName: "Document Workspace Approval",
    });
  };

  const handleDecisionSubmit = (values: DecisionReasonValues) => {
    if (decisionModal === "reject") {
      updateDocumentStatus(doc.id, "Rejected", {
        reason: values.reason,
        stageName: "Reviewer Rejection",
      });
    } else if (decisionModal === "changes") {
      updateDocumentStatus(doc.id, "Draft", {
        reason: values.reason,
        stageName: "Changes Requested",
        isRequestChanges: true,
      });
    }
    decisionForm.reset();
    setDecisionModal(null);
  };

  const handleCommentSubmit = (values: CommentFormValues) => {
    addDocumentComment(doc.id, values.content.trim());
    commentForm.reset();
  };

  const handleRerunValidation = async () => {
    setValidating(true);
    await new Promise((r) => setTimeout(r, 550));
    rerunDocumentValidation(doc.id);
    setValidating(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Action Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5 min-w-0">
          <Link
            href="/documents"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] transition-colors hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Documents
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-[#0F172A]">
              {doc.name}
            </h1>
            <StatusBadge status={doc.status} size="md" />
            <StatusBadge status={doc.priority} showDot={false} />
          </div>
          <p className="text-xs text-[#64748B]">
            <span className="font-mono font-medium text-[#334155]">{doc.id}</span> · {doc.type} ·
            Updated {formatDateTime(doc.updatedAt)}
          </p>
        </div>

        {/* Review Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadDocumentFile(doc);
              addToast("Download started", `Downloading ${doc.name}`, "info");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-[#E2E8F0] bg-white px-3 text-sm font-medium text-[#334155] shadow-sm transition-colors hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-[#64748B]" />
            Download
          </button>

          <button
            type="button"
            disabled={!permissions.canApproveDocuments}
            onClick={() => {
              decisionForm.reset();
              setDecisionModal("changes");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-amber-200 bg-amber-50 px-3 text-sm font-medium text-[#B45309] transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" />
            Request Changes
          </button>

          <button
            type="button"
            disabled={!permissions.canApproveDocuments}
            onClick={() => {
              decisionForm.reset();
              setDecisionModal("reject");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-red-200 bg-white px-3 text-sm font-medium text-[#EF4444] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>

          <button
            type="button"
            disabled={!permissions.canApproveDocuments || doc.status === "Approved"}
            onClick={handleApprove}
            className="inline-flex h-9 items-center gap-1.5 rounded-control bg-[#16A34A] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCircle2 className="h-4 w-4" />
            {doc.status === "Approved" ? "Approved" : "Approve"}
          </button>
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 Columns: PDF Preview + Interactive Workspace Tabs */}
        <div className="xl:col-span-8 space-y-6">
          <PdfPreviewPanel
            document={doc}
            onDownload={() => addToast("Download started", `Downloading ${doc.name}`, "info")}
          />

          {/* Workspace Intelligence Tabs */}
          <div className="overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    {
                      id: "validation",
                      label: "Validation Results",
                      count: doc.validationChecks.length,
                    },
                    {
                      id: "approvals",
                      label: "Approval History",
                      count: doc.approvalHistory.length,
                    },
                    { id: "comments", label: "Comments", count: doc.comments.length },
                    { id: "activity", label: "Activity Timeline", count: docAuditEntries.length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative flex items-center gap-1.5 whitespace-nowrap px-3.5 py-3.5 text-sm font-medium transition-colors",
                      activeTab === tab.id
                        ? "text-[#2563EB]"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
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

              {activeTab === "validation" && (
                <button
                  type="button"
                  disabled={validating}
                  onClick={handleRerunValidation}
                  className="my-2 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5 text-[#2563EB]", validating && "animate-spin")} />
                  {validating ? "Running checks..." : "Re-run Validation"}
                </button>
              )}
            </div>

            <div className="p-5">
              {/* Validation Results Tab */}
              {activeTab === "validation" && (
                <div className="space-y-3">
                  {doc.validationChecks.map((check) => (
                    <div
                      key={check.id}
                      className="flex flex-col gap-3 rounded-control border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {check.status === "pass" && (
                            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                          )}
                          {check.status === "warning" && (
                            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                          )}
                          {check.status === "fail" && <XCircle className="h-4 w-4 text-[#EF4444]" />}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#0F172A]">{check.ruleName}</p>
                            <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] border border-[#E2E8F0]">
                              {check.category}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                            {check.message}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1 shrink-0">
                        <StatusBadge status={check.status} />
                        {check.confidence !== undefined && (
                          <span className="text-[11px] text-[#64748B] tabular-nums">
                            {check.confidence}% confidence
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Approval History Tab */}
              {activeTab === "approvals" && (
                <div className="space-y-3">
                  {doc.approvalHistory.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#64748B]">
                      No approval stages recorded yet. Document is currently in Draft state.
                    </p>
                  ) : (
                    doc.approvalHistory.map((step) => (
                      <div
                        key={step.id}
                        className="flex flex-col gap-2 rounded-control border border-[#E2E8F0] p-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="flex items-start gap-3">
                          <UserAvatar name={step.reviewerName} size="sm" />
                          <div>
                            <p className="text-sm font-semibold text-[#0F172A]">{step.stage}</p>
                            <p className="text-xs text-[#64748B]">
                              {step.reviewerName} · {step.reviewerRole}
                            </p>
                            {step.notes && (
                              <p className="mt-1.5 rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569]">
                                &ldquo;{step.notes}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0">
                          <StatusBadge status={step.status} />
                          <span className="text-[11px] text-[#94A3B8]">
                            {formatDateTime(step.timestamp)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Comments Tab */}
              {activeTab === "comments" && (
                <div className="space-y-5">
                  {doc.comments.length === 0 ? (
                    <div className="rounded-control border border-dashed border-[#CBD5E1] py-8 text-center">
                      <MessageSquare className="mx-auto h-6 w-6 text-[#94A3B8]" />
                      <p className="mt-2 text-sm font-medium text-[#0F172A]">No comments yet</p>
                      <p className="text-xs text-[#64748B]">
                        Leave review notes or collaboration feedback below.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {doc.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-control border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <UserAvatar name={c.authorName} initials={c.authorInitials} size="sm" />
                              <div>
                                <p className="text-sm font-semibold text-[#0F172A]">
                                  {c.authorName}
                                </p>
                                <p className="text-[11px] text-[#64748B]">{c.authorRole}</p>
                              </div>
                            </div>
                            <span className="text-xs text-[#94A3B8]">
                              {formatDateTime(c.createdAt)}
                            </span>
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#334155]">
                            {c.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={commentForm.handleSubmit(handleCommentSubmit)}
                    className="space-y-2.5 border-t border-[#E2E8F0] pt-4"
                  >
                    <label className="block text-xs font-semibold text-[#334155]">
                      Add Reviewer Comment
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Write a note for stakeholders or audit records..."
                      {...commentForm.register("content")}
                      className="w-full rounded-control border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    />
                    {commentForm.formState.errors.content && (
                      <p className="text-xs text-[#EF4444]">
                        {commentForm.formState.errors.content.message}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Post Comment
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Activity Timeline Tab */}
              {activeTab === "activity" && (
                <div>
                  {docAuditEntries.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#64748B]">
                      No audit events recorded for this document yet.
                    </p>
                  ) : (
                    <ActivityTimeline entries={docAuditEntries} showMetadata />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Document Metadata Panel */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Validation Health Score Card */}
          <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">Validation Score</h2>
                  <p className="text-xs text-[#64748B]">Automated policy & OCR engine</p>
                </div>
              </div>
              <span
                className={cn(
                  "text-xl font-bold tabular-nums",
                  doc.validationScore >= 90
                    ? "text-[#16A34A]"
                    : doc.validationScore >= 75
                    ? "text-[#F59E0B]"
                    : "text-[#EF4444]"
                )}
              >
                {doc.validationScore}%
              </span>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  doc.validationScore >= 90
                    ? "bg-[#16A34A]"
                    : doc.validationScore >= 75
                    ? "bg-[#F59E0B]"
                    : "bg-[#EF4444]"
                )}
                style={{ width: `${doc.validationScore}%` }}
              />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">{doc.summary}</p>
          </div>

          {/* Structured Metadata Card */}
          <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
            <h2 className="text-sm font-semibold text-[#0F172A]">Document Metadata</h2>

            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Building2 className="h-3.5 w-3.5" />
                  Entity
                </dt>
                <dd className="text-right text-xs font-semibold text-[#0F172A]">
                  {doc.metadata.entityName}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Hash className="h-3.5 w-3.5" />
                  Reference
                </dt>
                <dd className="font-mono text-xs font-medium text-[#334155]">
                  {doc.metadata.referenceNumber}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5" />
                  Jurisdiction
                </dt>
                <dd className="text-xs font-medium text-[#334155]">{doc.metadata.jurisdiction}</dd>
              </div>

              {doc.metadata.amount && (
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                    <FileText className="h-3.5 w-3.5" />
                    Declared Value
                  </dt>
                  <dd className="text-xs font-semibold text-[#2563EB]">{doc.metadata.amount}</dd>
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5" />
                  Created
                </dt>
                <dd className="text-xs text-[#334155]">
                  {formatDate(doc.createdAt, preferences.dateFormat)}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Clock className="h-3.5 w-3.5" />
                  Review Due
                </dt>
                <dd className="text-xs font-medium text-[#0F172A]">
                  {formatDate(doc.dueDate, preferences.dateFormat)}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#64748B]">
                  <FileText className="h-3.5 w-3.5" />
                  File Info
                </dt>
                <dd className="text-xs text-[#334155]">
                  {formatFileSize(doc.fileSizeBytes)} · {doc.pageCount} pages
                </dd>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3.5">
                <dt className="text-xs text-[#64748B]">Document Owner</dt>
                <dd className="mt-2 flex items-center gap-2.5">
                  <UserAvatar name={doc.ownerName} size="sm" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">{doc.ownerName}</p>
                    <p className="text-[11px] text-[#64748B]">{doc.ownerDepartment}</p>
                  </div>
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Assigned Reviewer</dt>
                <dd className="mt-2 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={doc.assignedReviewerName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {doc.assignedReviewerName}
                      </p>
                      <p className="text-[11px] text-[#64748B]">Designated Approver</p>
                    </div>
                  </div>
                  <select
                    aria-label="Reassign document reviewer"
                    disabled={!permissions.canApproveDocuments}
                    value={doc.assignedReviewerId}
                    onChange={(e) => assignDocumentReviewer(doc.id, e.target.value)}
                    className="h-8 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-white focus:border-[#2563EB] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {teamMembers
                      .filter((m) => m.status === "Active" && m.role !== "Employee")
                      .map((member) => (
                        <option key={member.id} value={member.id}>
                          Assign: {member.name} ({member.role})
                        </option>
                      ))}
                  </select>
                </dd>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3.5">
                <dt className="text-xs text-[#64748B]">Active Workflow</dt>
                <dd className="mt-2">
                  <Link
                    href={`/workflows/builder?id=${doc.workflowId}`}
                    className="flex items-center justify-between rounded-control border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Workflow className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      <span className="truncate">{doc.workflowName}</span>
                    </span>
                    <span className="text-[11px] text-[#2563EB]">Open</span>
                  </Link>
                </dd>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Tag className="h-3.5 w-3.5" />
                  Tags
                </dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {doc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]"
                    >
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Reject / Request Changes Modal */}
      <Modal
        open={decisionModal !== null}
        onClose={() => setDecisionModal(null)}
        title={
          decisionModal === "reject"
            ? `Reject "${doc.name}"`
            : `Request Changes on "${doc.name}"`
        }
        description={
          decisionModal === "reject"
            ? "A documented rejection rationale is required for regulatory audit compliance."
            : "Specify the revisions required before this document can re-enter approval."
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDecisionModal(null)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="decision-reason-form"
              className={cn(
                "rounded-control px-4 py-2 text-sm font-medium text-white shadow-sm",
                decisionModal === "reject"
                  ? "bg-[#EF4444] hover:bg-red-600"
                  : "bg-[#F59E0B] hover:bg-amber-600"
              )}
            >
              {decisionModal === "reject" ? "Confirm Rejection" : "Send Change Request"}
            </button>
          </>
        }
      >
        <form
          id="decision-reason-form"
          onSubmit={decisionForm.handleSubmit(handleDecisionSubmit)}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold text-[#334155]">
            {decisionModal === "reject" ? "Mandatory Rejection Reason *" : "Requested Changes *"}
          </label>
          <textarea
            rows={4}
            placeholder={
              decisionModal === "reject"
                ? "e.g. Duplicate invoice number detected on Schedule C; missing valid notary seal."
                : "e.g. Please attach updated NY-DFS Form 402 endorsement with effective date."
            }
            {...decisionForm.register("reason")}
            className="w-full rounded-control border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {decisionForm.formState.errors.reason && (
            <p className="text-xs text-[#EF4444]">
              {decisionForm.formState.errors.reason.message}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}
