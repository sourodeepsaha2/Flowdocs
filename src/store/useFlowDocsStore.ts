"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_DOCUMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PREFERENCES,
  INITIAL_TEAM_MEMBERS,
  INITIAL_WORKFLOWS,
} from "@/data/mockData";
import { generateId, getInitials } from "@/lib/utils";
import type {
  AuditEventType,
  AuditLogEntry,
  DocumentItem,
  DocumentStatus,
  DocumentType,
  NotificationItem,
  PriorityLevel,
  RoleType,
  SerializedWorkflowEdge,
  SerializedWorkflowNode,
  TeamMember,
  ToastMessage,
  ToastVariant,
  UserPreferences,
  WorkflowItem,
} from "@/types";

interface UploadDocumentInput {
  name: string;
  type: DocumentType;
  fileSizeBytes: number;
  workflowId: string;
  priority: PriorityLevel;
  entityName: string;
  summary: string;
  localFileUrl?: string;
  localFileMime?: string;
}

interface FlowDocsState {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;

  // Core persisted entities
  documents: DocumentItem[];
  workflows: WorkflowItem[];
  auditLogs: AuditLogEntry[];
  teamMembers: TeamMember[];
  notifications: NotificationItem[];
  preferences: UserPreferences;

  // Baseline KPI offsets so realistic enterprise totals react dynamically to actions
  baseTotalDocuments: number;
  basePendingApprovals: number;
  baseApprovedThisMonth: number;
  baseRejectedDocuments: number;

  // Transient UI state (not persisted)
  uploadModalOpen: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  toasts: ToastMessage[];

  // UI actions
  setUploadModalOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  addToast: (title: string, description?: string, variant?: ToastVariant) => void;
  removeToast: (id: string) => void;

  // Audit helper (append-only)
  appendAuditLog: (params: {
    eventType: AuditEventType;
    description: string;
    documentId?: string;
    documentName?: string;
    workflowId?: string;
    workflowName?: string;
    metadata?: Record<string, string>;
  }) => void;

  // Document actions
  addDocument: (input: UploadDocumentInput) => DocumentItem;
  deleteDocuments: (ids: string[]) => void;
  updateDocumentStatus: (
    id: string,
    status: DocumentStatus,
    options?: { reason?: string; stageName?: string; isRequestChanges?: boolean }
  ) => void;
  addDocumentComment: (documentId: string, content: string, type?: "comment" | "approval" | "rejection" | "changes_requested") => void;
  rerunDocumentValidation: (documentId: string) => void;
  assignDocumentReviewer: (documentId: string, reviewerId: string) => void;

  // Workflow actions
  createWorkflow: (input: {
    name: string;
    description: string;
    category: string;
    status: "Active" | "Inactive";
  }) => WorkflowItem;
  duplicateWorkflow: (id: string) => WorkflowItem | null;
  toggleWorkflowStatus: (id: string) => void;
  deleteWorkflow: (id: string) => void;
  saveWorkflowGraph: (
    id: string,
    payload: {
      name: string;
      nodes: SerializedWorkflowNode[];
      edges: SerializedWorkflowEdge[];
      publish?: boolean;
    }
  ) => void;

  // Team actions
  inviteMember: (input: {
    name: string;
    email: string;
    department: string;
    role: RoleType;
  }) => TeamMember;
  updateMemberRole: (memberId: string, role: RoleType) => void;
  toggleMemberStatus: (memberId: string) => void;
  removeMember: (memberId: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Preferences
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetDemoData: () => void;
}

const BASE_DOC_COUNT = INITIAL_DOCUMENTS.length;
const BASE_PENDING_COUNT = INITIAL_DOCUMENTS.filter((d) => d.status === "Pending Approval").length;
const BASE_APPROVED_COUNT = INITIAL_DOCUMENTS.filter((d) => d.status === "Approved").length;
const BASE_REJECTED_COUNT = INITIAL_DOCUMENTS.filter((d) => d.status === "Rejected").length;

export const useFlowDocsStore = create<FlowDocsState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      documents: INITIAL_DOCUMENTS,
      workflows: INITIAL_WORKFLOWS,
      auditLogs: INITIAL_AUDIT_LOGS,
      teamMembers: INITIAL_TEAM_MEMBERS,
      notifications: INITIAL_NOTIFICATIONS,
      preferences: INITIAL_PREFERENCES,

      baseTotalDocuments: 12480 - BASE_DOC_COUNT,
      basePendingApprovals: 248 - BASE_PENDING_COUNT,
      baseApprovedThisMonth: 1842 - BASE_APPROVED_COUNT,
      baseRejectedDocuments: 37 - BASE_REJECTED_COUNT,

      uploadModalOpen: false,
      sidebarCollapsed: false,
      mobileNavOpen: false,
      toasts: [],

      setUploadModalOpen: (open) => set({ uploadModalOpen: open }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

      addToast: (title, description, variant = "info") => {
        const id = generateId("TST");
        set((state) => ({
          toasts: [...state.toasts, { id, title, description, variant }],
        }));
        if (typeof window !== "undefined") {
          window.setTimeout(() => {
            get().removeToast(id);
          }, 4200);
        }
      },

      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),

      appendAuditLog: (params) => {
        const { preferences } = get();
        const entry: AuditLogEntry = {
          id: generateId("AUD"),
          eventType: params.eventType,
          actorId: "usr-01",
          actorName: preferences.profileName,
          actorRole: preferences.activeSimulatedRole,
          actorInitials: getInitials(preferences.profileName),
          documentId: params.documentId,
          documentName: params.documentName,
          workflowId: params.workflowId,
          workflowName: params.workflowName,
          description: params.description,
          timestamp: new Date().toISOString(),
          ipAddress: "10.24.118.10",
          metadata: params.metadata,
        };
        set((state) => ({
          auditLogs: [entry, ...state.auditLogs],
        }));
      },

      addDocument: (input) => {
        const state = get();
        const workflow =
          state.workflows.find((w) => w.id === input.workflowId) ?? state.workflows[0];
        const now = new Date().toISOString();
        const due = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        const newDocId = `DOC-${Math.floor(8500 + Math.random() * 1400)}`;

        const newDoc: DocumentItem = {
          id: newDocId,
          name: input.name,
          type: input.type,
          ownerId: "usr-01",
          ownerName: state.preferences.profileName,
          ownerDepartment: state.preferences.profileDepartment,
          createdAt: now,
          updatedAt: now,
          dueDate: due,
          status: state.preferences.autoRunValidation ? "Pending Approval" : "Draft",
          priority: input.priority,
          fileSizeBytes: input.fileSizeBytes,
          pageCount: Math.max(1, Math.min(28, Math.round(input.fileSizeBytes / 180000) || 4)),
          workflowId: workflow.id,
          workflowName: workflow.name,
          assignedReviewerId: "usr-02",
          assignedReviewerName: "Elena Rostova",
          summary:
            input.summary ||
            `Uploaded ${input.type.toLowerCase()} document routed through ${workflow.name} for automated validation and review.`,
          tags: [input.type.split(" ")[0], "Local Upload", "Automated"],
          validationScore: 95,
          localFileUrl: input.localFileUrl,
          localFileMime: input.localFileMime,
          isLocalUpload: Boolean(input.localFileUrl),
          metadata: {
            entityName: input.entityName || "Enterprise Counterparty LLC",
            referenceNumber: `REF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
            jurisdiction: "New York, USA",
            effectiveDate: new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
            }),
          },
          validationChecks: [
            {
              id: generateId("VC"),
              ruleName: "File Format & Integrity Verification",
              category: "Schema",
              status: "pass",
              confidence: 99.6,
              message: "Document structure parsed with zero corrupt streams.",
              checkedAt: now,
            },
            {
              id: generateId("VC"),
              ruleName: "AI Metadata & Entity Extraction",
              category: "OCR & AI",
              status: "pass",
              confidence: 94.8,
              message: `Matched document classification: ${input.type}.`,
              checkedAt: now,
            },
            {
              id: generateId("VC"),
              ruleName: "PII & Malware Security Scan",
              category: "Security",
              status: "pass",
              confidence: 99.9,
              message: "Clean payload verified against enterprise DLP rules.",
              checkedAt: now,
            },
          ],
          approvalHistory: [
            {
              id: generateId("AH"),
              stage: "Automated Validation Gate",
              reviewerName: "FlowDocs Rule Engine",
              reviewerRole: "Administrator",
              status: "Approved",
              timestamp: now,
              notes: "All 3 automated ingestion checks passed.",
            },
            {
              id: generateId("AH"),
              stage: "Primary Reviewer Sign-Off",
              reviewerName: "Elena Rostova",
              reviewerRole: "Manager",
              status: "Pending",
              timestamp: now,
            },
          ],
          comments: [],
        };

        set((s) => ({
          documents: [newDoc, ...s.documents],
          notifications: [
            {
              id: generateId("NTF"),
              title: "New document uploaded",
              message: `${newDoc.name} entered ${workflow.name} (${newDoc.status}).`,
              timestamp: now,
              read: false,
              severity: "info",
              href: `/documents/${newDoc.id}`,
            },
            ...s.notifications,
          ],
        }));

        get().appendAuditLog({
          eventType: "Document Uploaded",
          documentId: newDoc.id,
          documentName: newDoc.name,
          workflowId: workflow.id,
          workflowName: workflow.name,
          description: `Uploaded ${newDoc.name} into ${workflow.name} with priority ${newDoc.priority}.`,
          metadata: { Type: newDoc.type, Status: newDoc.status },
        });

        if (state.preferences.autoRunValidation) {
          get().appendAuditLog({
            eventType: "Validation Completed",
            documentId: newDoc.id,
            documentName: newDoc.name,
            description: `Automated ingestion checks passed with ${newDoc.validationScore}% confidence.`,
            metadata: { Score: `${newDoc.validationScore}%` },
          });
        }

        return newDoc;
      },

      deleteDocuments: (ids) => {
        const { documents } = get();
        const targets = documents.filter((d) => ids.includes(d.id));
        if (targets.length === 0) return;

        set((state) => ({
          documents: state.documents.filter((d) => !ids.includes(d.id)),
        }));

        targets.forEach((doc) => {
          get().appendAuditLog({
            eventType: "Document Deleted",
            documentId: doc.id,
            documentName: doc.name,
            description: `Removed ${doc.name} (${doc.id}) from active repository.`,
          });
        });

        get().addToast(
          targets.length === 1 ? "Document deleted" : `${targets.length} documents deleted`,
          targets.length === 1 ? `${targets[0].name} was removed.` : "Selected documents have been removed.",
          "info"
        );
      },

      updateDocumentStatus: (id, status, options) => {
        const state = get();
        const target = state.documents.find((d) => d.id === id);
        if (!target) return;

        const now = new Date().toISOString();
        const actorName = state.preferences.profileName;
        const actorRole = state.preferences.activeSimulatedRole;
        const isChanges = Boolean(options?.isRequestChanges);

        const stepStatus: "Approved" | "Rejected" | "Pending" | "Changes Requested" =
          isChanges
            ? "Changes Requested"
            : status === "Approved"
            ? "Approved"
            : status === "Rejected"
            ? "Rejected"
            : "Pending";

        const commentType: "comment" | "approval" | "rejection" | "changes_requested" =
          isChanges
            ? "changes_requested"
            : status === "Approved"
            ? "approval"
            : status === "Rejected"
            ? "rejection"
            : "comment";

        set((s) => ({
          documents: s.documents.map((doc) => {
            if (doc.id !== id) return doc;
            const nextComments = options?.reason
              ? [
                  ...doc.comments,
                  {
                    id: generateId("CM"),
                    authorId: "usr-01",
                    authorName: actorName,
                    authorRole: actorRole,
                    authorInitials: getInitials(actorName),
                    content: options.reason,
                    createdAt: now,
                    type: commentType,
                  },
                ]
              : doc.comments;

            return {
              ...doc,
              status,
              updatedAt: now,
              approvalHistory: [
                ...doc.approvalHistory,
                {
                  id: generateId("AH"),
                  stage: options?.stageName ?? (isChanges ? "Revision Requested" : "Reviewer Decision"),
                  reviewerName: actorName,
                  reviewerRole: actorRole,
                  status: stepStatus,
                  timestamp: now,
                  notes: options?.reason,
                },
              ],
              comments: nextComments,
            };
          }),
          notifications: [
            {
              id: generateId("NTF"),
              title: isChanges
                ? "Changes requested"
                : status === "Approved"
                ? "Document approved"
                : status === "Rejected"
                ? "Document rejected"
                : "Document status updated",
              message: `${target.name} was marked as ${isChanges ? "Changes Requested (Draft)" : status} by ${actorName}.`,
              timestamp: now,
              read: false,
              severity:
                status === "Approved"
                  ? "success"
                  : status === "Rejected"
                  ? "danger"
                  : "warning",
              href: `/documents/${target.id}`,
            },
            ...s.notifications,
          ],
        }));

        const auditEvent: AuditEventType = isChanges
          ? "Changes Requested"
          : status === "Approved"
          ? "Document Approved"
          : status === "Rejected"
          ? "Document Rejected"
          : "Approval Requested";

        get().appendAuditLog({
          eventType: auditEvent,
          documentId: target.id,
          documentName: target.name,
          workflowId: target.workflowId,
          workflowName: target.workflowName,
          description: options?.reason
            ? `${auditEvent} on ${target.name}: "${options.reason}"`
            : `${auditEvent} on ${target.name} (${target.id}).`,
          metadata: { Status: status, Reviewer: actorName },
        });

        get().addToast(
          isChanges
            ? "Changes requested"
            : status === "Approved"
            ? "Document approved"
            : status === "Rejected"
            ? "Document rejected"
            : "Status updated",
          `${target.name} has been updated and logged to the audit trail.`,
          status === "Approved" ? "success" : status === "Rejected" ? "error" : "warning"
        );
      },

      addDocumentComment: (documentId, content, type = "comment") => {
        const state = get();
        const target = state.documents.find((d) => d.id === documentId);
        if (!target) return;
        const now = new Date().toISOString();

        set((s) => ({
          documents: s.documents.map((doc) =>
            doc.id !== documentId
              ? doc
              : {
                  ...doc,
                  updatedAt: now,
                  comments: [
                    ...doc.comments,
                    {
                      id: generateId("CM"),
                      authorId: "usr-01",
                      authorName: s.preferences.profileName,
                      authorRole: s.preferences.activeSimulatedRole,
                      authorInitials: getInitials(s.preferences.profileName),
                      content,
                      createdAt: now,
                      type,
                    },
                  ],
                }
          ),
        }));

        get().appendAuditLog({
          eventType: "Comment Added",
          documentId: target.id,
          documentName: target.name,
          description: `Added reviewer comment on ${target.name}.`,
        });

        get().addToast("Comment posted", `Added to ${target.name}.`, "success");
      },

      rerunDocumentValidation: (documentId) => {
        const target = get().documents.find((d) => d.id === documentId);
        if (!target) return;
        const now = new Date().toISOString();

        set((s) => ({
          documents: s.documents.map((doc) => {
            if (doc.id !== documentId) return doc;
            const refreshedChecks = doc.validationChecks.map((chk) => ({
              ...chk,
              checkedAt: now,
              confidence: chk.confidence ? Math.min(99.9, Number((chk.confidence + 0.2).toFixed(1))) : 98.5,
            }));
            return {
              ...doc,
              updatedAt: now,
              validationScore: Math.min(99, doc.validationScore + 1),
              validationChecks: refreshedChecks,
            };
          }),
        }));

        get().appendAuditLog({
          eventType: "Validation Completed",
          documentId: target.id,
          documentName: target.name,
          description: `Re-ran automated compliance and schema validation rules on ${target.name}.`,
        });

        get().addToast("Validation completed", `Checks refreshed for ${target.name}.`, "success");
      },

      assignDocumentReviewer: (documentId, reviewerId) => {
        const state = get();
        const target = state.documents.find((d) => d.id === documentId);
        const reviewer = state.teamMembers.find((m) => m.id === reviewerId);
        if (!target || !reviewer || target.assignedReviewerId === reviewer.id) return;

        const now = new Date().toISOString();
        set((s) => ({
          documents: s.documents.map((doc) =>
            doc.id !== documentId
              ? doc
              : {
                  ...doc,
                  assignedReviewerId: reviewer.id,
                  assignedReviewerName: reviewer.name,
                  updatedAt: now,
                }
          ),
          notifications: [
            {
              id: generateId("NTF"),
              title: "Reviewer reassigned",
              message: `${reviewer.name} is now assigned to review ${target.name}.`,
              timestamp: now,
              read: false,
              severity: "info",
              href: `/documents/${target.id}`,
            },
            ...s.notifications,
          ],
        }));

        get().appendAuditLog({
          eventType: "Reviewer Assigned",
          documentId: target.id,
          documentName: target.name,
          workflowId: target.workflowId,
          workflowName: target.workflowName,
          description: `Reassigned primary reviewer on ${target.name} from ${target.assignedReviewerName} to ${reviewer.name}.`,
          metadata: { Previous: target.assignedReviewerName, Assignee: reviewer.name },
        });

        get().addToast(
          "Reviewer assigned",
          `${reviewer.name} assigned to ${target.name}.`,
          "success"
        );
      },

      createWorkflow: (input) => {
        const now = new Date().toISOString();
        const id = `wf-${Date.now().toString(36)}`;
        const newWorkflow: WorkflowItem = {
          id,
          name: input.name,
          description: input.description,
          category: input.category,
          stages: 3,
          documentsProcessed: 0,
          successRate: 100,
          avgTurnaroundHours: 1.5,
          lastModified: now,
          status: input.status,
          version: "v1.0",
          nodes: [
            {
              id: `${id}-1`,
              type: "workflowNode",
              position: { x: 80, y: 160 },
              data: {
                label: "Document Upload",
                kind: "document_upload",
                description: "Entry point for incoming enterprise documents.",
                executionState: "idle",
              },
            },
            {
              id: `${id}-2`,
              type: "workflowNode",
              position: { x: 380, y: 160 },
              data: {
                label: "Data Validation",
                kind: "data_validation",
                description: "Runs schema and regulatory compliance checks.",
                validationProfile: "Enterprise Standard",
                executionState: "idle",
              },
            },
            {
              id: `${id}-3`,
              type: "workflowNode",
              position: { x: 680, y: 160 },
              data: {
                label: "Final Approval",
                kind: "final_approval",
                description: "Completes workflow and archives signed record.",
                assigneeRole: "Manager",
                slaHours: 12,
                executionState: "idle",
              },
            },
          ],
          edges: [
            { id: `${id}-e1`, source: `${id}-1`, target: `${id}-2`, animated: true },
            { id: `${id}-e2`, source: `${id}-2`, target: `${id}-3`, animated: true },
          ],
        };

        set((s) => ({
          workflows: [newWorkflow, ...s.workflows],
        }));

        get().appendAuditLog({
          eventType: "Workflow Updated",
          workflowId: newWorkflow.id,
          workflowName: newWorkflow.name,
          description: `Created workflow "${newWorkflow.name}" in ${newWorkflow.category}.`,
        });

        get().addToast("Workflow created", `"${newWorkflow.name}" is ready to configure.`, "success");
        return newWorkflow;
      },

      duplicateWorkflow: (id) => {
        const original = get().workflows.find((w) => w.id === id);
        if (!original) return null;
        const now = new Date().toISOString();
        const copyId = `wf-${Date.now().toString(36)}`;
        const copy: WorkflowItem = {
          ...original,
          id: copyId,
          name: `${original.name} (Copy)`,
          documentsProcessed: 0,
          status: "Inactive",
          version: "v1.0",
          lastModified: now,
          nodes: original.nodes.map((n) => ({ ...n, data: { ...n.data } })),
          edges: original.edges.map((e) => ({ ...e })),
        };
        set((s) => ({ workflows: [copy, ...s.workflows] }));
        get().appendAuditLog({
          eventType: "Workflow Updated",
          workflowId: copy.id,
          workflowName: copy.name,
          description: `Duplicated "${original.name}" into "${copy.name}".`,
        });
        get().addToast("Workflow duplicated", `Created "${copy.name}".`, "success");
        return copy;
      },

      toggleWorkflowStatus: (id) => {
        const target = get().workflows.find((w) => w.id === id);
        if (!target) return;
        const nextStatus = target.status === "Active" ? "Inactive" : "Active";
        const now = new Date().toISOString();
        set((s) => ({
          workflows: s.workflows.map((w) =>
            w.id === id ? { ...w, status: nextStatus, lastModified: now } : w
          ),
        }));
        get().appendAuditLog({
          eventType: nextStatus === "Active" ? "Workflow Published" : "Workflow Updated",
          workflowId: target.id,
          workflowName: target.name,
          description: `Set workflow "${target.name}" status to ${nextStatus}.`,
        });
        get().addToast(
          `Workflow ${nextStatus.toLowerCase()}`,
          `"${target.name}" is now ${nextStatus}.`,
          nextStatus === "Active" ? "success" : "info"
        );
      },

      deleteWorkflow: (id) => {
        const target = get().workflows.find((w) => w.id === id);
        if (!target) return;
        set((s) => ({
          workflows: s.workflows.filter((w) => w.id !== id),
        }));
        get().appendAuditLog({
          eventType: "Workflow Updated",
          workflowId: target.id,
          workflowName: target.name,
          description: `Deleted workflow "${target.name}".`,
        });
        get().addToast("Workflow deleted", `"${target.name}" was removed.`, "info");
      },

      saveWorkflowGraph: (id, payload) => {
        const target = get().workflows.find((w) => w.id === id);
        const now = new Date().toISOString();

        if (!target) {
          // Create new workflow if saved from a fresh builder canvas
          const newWf: WorkflowItem = {
            id,
            name: payload.name,
            description: "Custom automation workflow authored in the visual builder.",
            category: "Custom",
            stages: payload.nodes.length,
            documentsProcessed: 0,
            successRate: 100,
            avgTurnaroundHours: 2.0,
            lastModified: now,
            status: payload.publish ? "Active" : "Inactive",
            version: "v1.0",
            nodes: payload.nodes,
            edges: payload.edges,
          };
          set((s) => ({ workflows: [newWf, ...s.workflows] }));
        } else {
          const currentMinor = parseFloat(target.version.replace("v", "")) || 1.0;
          const nextVersion = payload.publish
            ? `v${(currentMinor + 0.1).toFixed(1)}`
            : target.version;

          set((s) => ({
            workflows: s.workflows.map((w) =>
              w.id === id
                ? {
                    ...w,
                    name: payload.name,
                    stages: payload.nodes.length,
                    nodes: payload.nodes,
                    edges: payload.edges,
                    lastModified: now,
                    version: nextVersion,
                    status: payload.publish ? "Active" : w.status,
                  }
                : w
            ),
          }));
        }

        get().appendAuditLog({
          eventType: payload.publish ? "Workflow Published" : "Workflow Updated",
          workflowId: id,
          workflowName: payload.name,
          description: payload.publish
            ? `Published "${payload.name}" with ${payload.nodes.length} stages and ${payload.edges.length} connections.`
            : `Saved draft changes to "${payload.name}" (${payload.nodes.length} nodes).`,
          metadata: { Nodes: String(payload.nodes.length), Edges: String(payload.edges.length) },
        });

        get().addToast(
          payload.publish ? "Workflow published" : "Workflow saved",
          payload.publish
            ? `"${payload.name}" is now active in production.`
            : `Changes to "${payload.name}" saved locally.`,
          "success"
        );
      },

      inviteMember: (input) => {
        const now = new Date().toISOString();
        const colors = ["#2563EB", "#1D4ED8", "#0F172A", "#0284C7", "#4F46E5", "#0369A1"];
        const member: TeamMember = {
          id: generateId("USR"),
          name: input.name,
          email: input.email,
          initials: getInitials(input.name),
          avatarColor: colors[Math.floor(Math.random() * colors.length)],
          department: input.department,
          role: input.role,
          status: "Invited",
          lastActive: now,
          documentsReviewed: 0,
        };
        set((s) => ({ teamMembers: [member, ...s.teamMembers] }));
        get().appendAuditLog({
          eventType: "Member Invited",
          description: `Invited ${member.name} (${member.email}) as ${member.role} in ${member.department}.`,
          metadata: { Role: member.role, Department: member.department },
        });
        get().addToast("Invitation sent", `${member.name} was invited as ${member.role}.`, "success");
        return member;
      },

      updateMemberRole: (memberId, role) => {
        const member = get().teamMembers.find((m) => m.id === memberId);
        if (!member || member.role === role) return;
        set((s) => ({
          teamMembers: s.teamMembers.map((m) => (m.id === memberId ? { ...m, role } : m)),
        }));
        get().appendAuditLog({
          eventType: "Role Updated",
          description: `Updated ${member.name}'s role from ${member.role} to ${role}.`,
          metadata: { Previous: member.role, New: role },
        });
        get().addToast("Role updated", `${member.name} is now assigned ${role}.`, "success");
      },

      toggleMemberStatus: (memberId) => {
        const member = get().teamMembers.find((m) => m.id === memberId);
        if (!member) return;
        const nextStatus = member.status === "Active" ? "Inactive" : "Active";
        set((s) => ({
          teamMembers: s.teamMembers.map((m) =>
            m.id === memberId ? { ...m, status: nextStatus } : m
          ),
        }));
        get().addToast("Member status updated", `${member.name} is now ${nextStatus}.`, "info");
      },

      removeMember: (memberId) => {
        const member = get().teamMembers.find((m) => m.id === memberId);
        if (!member) return;
        set((s) => ({
          teamMembers: s.teamMembers.filter((m) => m.id !== memberId),
        }));
        get().addToast("Member removed", `${member.name} was removed from workspace.`, "info");
      },

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      updatePreferences: (patch) => {
        set((s) => ({
          preferences: { ...s.preferences, ...patch },
          sidebarCollapsed:
            patch.sidebarCollapsedByDefault !== undefined
              ? patch.sidebarCollapsedByDefault
              : s.sidebarCollapsed,
        }));
        get().appendAuditLog({
          eventType: "Settings Updated",
          description: `Updated workspace and user preference settings.`,
        });
        get().addToast("Preferences saved", "Your workspace settings have been persisted.", "success");
      },

      resetDemoData: () => {
        set({
          documents: INITIAL_DOCUMENTS,
          workflows: INITIAL_WORKFLOWS,
          auditLogs: INITIAL_AUDIT_LOGS,
          teamMembers: INITIAL_TEAM_MEMBERS,
          notifications: INITIAL_NOTIFICATIONS,
          preferences: INITIAL_PREFERENCES,
          sidebarCollapsed: false,
        });
        get().addToast("Demo data restored", "All sample documents, workflows, and logs have been reset.", "info");
      },
    }),
    {
      name: "flowdocs-enterprise-state-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        documents: state.documents.map((d) => ({
          ...d,
          // Keep small data URLs if present, strip oversized ones to protect localStorage quota
          localFileUrl:
            d.localFileUrl && d.localFileUrl.length < 1_500_000 ? d.localFileUrl : undefined,
        })),
        workflows: state.workflows,
        auditLogs: state.auditLogs,
        teamMembers: state.teamMembers,
        notifications: state.notifications,
        preferences: state.preferences,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
