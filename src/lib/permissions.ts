import type { RoleType } from "@/types";

export interface RolePermissions {
  canUploadDocuments: boolean;
  canApproveDocuments: boolean;
  canDeleteDocuments: boolean;
  canEditWorkflows: boolean;
  canManageTeam: boolean;
  canEditWorkspaceSettings: boolean;
  description: string;
}

/**
 * Simulated client-side UI permission matrix.
 * NOTE: This strictly controls frontend UI demonstration state and does NOT
 * represent server-side security or authorization enforcement.
 */
export const ROLE_PERMISSIONS: Record<RoleType, RolePermissions> = {
  Administrator: {
    canUploadDocuments: true,
    canApproveDocuments: true,
    canDeleteDocuments: true,
    canEditWorkflows: true,
    canManageTeam: true,
    canEditWorkspaceSettings: true,
    description: "Full access to documents, approvals, workflow orchestration, team roles, and workspace configuration.",
  },
  Manager: {
    canUploadDocuments: true,
    canApproveDocuments: true,
    canDeleteDocuments: true,
    canEditWorkflows: true,
    canManageTeam: false,
    canEditWorkspaceSettings: false,
    description: "Can approve/reject documents, edit automation workflows, and manage department files.",
  },
  Reviewer: {
    canUploadDocuments: true,
    canApproveDocuments: true,
    canDeleteDocuments: false,
    canEditWorkflows: false,
    canManageTeam: false,
    canEditWorkspaceSettings: false,
    description: "Can review, comment on, approve, reject, or request changes on assigned documents.",
  },
  Employee: {
    canUploadDocuments: true,
    canApproveDocuments: false,
    canDeleteDocuments: false,
    canEditWorkflows: false,
    canManageTeam: false,
    canEditWorkspaceSettings: false,
    description: "Can upload new documents, track validation status, and add comments.",
  },
};

export function getPermissionsForRole(role: RoleType): RolePermissions {
  return ROLE_PERMISSIONS[role];
}
