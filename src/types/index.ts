export type DocumentStatus =
  | "Draft"
  | "Processing"
  | "Pending Approval"
  | "Approved"
  | "Rejected";

export type DocumentType =
  | "Insurance Policy"
  | "KYC Verification"
  | "Loan Application"
  | "Financial Statement"
  | "Claim Settlement"
  | "Vendor Agreement"
  | "Compliance Report"
  | "Tax Filing";

export type PriorityLevel = "Critical" | "High" | "Medium" | "Low";

export type RoleType = "Administrator" | "Manager" | "Reviewer" | "Employee";

export type MemberStatus = "Active" | "Invited" | "Inactive";

export type ValidationSeverity = "pass" | "warning" | "fail";

export interface ValidationCheck {
  id: string;
  ruleName: string;
  category: "Schema" | "Compliance" | "Signature" | "OCR & AI" | "Security";
  status: ValidationSeverity;
  confidence?: number;
  message: string;
  checkedAt: string;
}

export interface DocumentComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: RoleType;
  authorInitials: string;
  content: string;
  createdAt: string;
  type?: "comment" | "approval" | "rejection" | "changes_requested";
}

export interface ApprovalStep {
  id: string;
  stage: string;
  reviewerName: string;
  reviewerRole: RoleType;
  status: "Approved" | "Rejected" | "Pending" | "Changes Requested";
  timestamp: string;
  notes?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: DocumentType;
  ownerId: string;
  ownerName: string;
  ownerDepartment: string;
  createdAt: string;
  updatedAt: string;
  dueDate: string;
  status: DocumentStatus;
  priority: PriorityLevel;
  fileSizeBytes: number;
  pageCount: number;
  workflowId: string;
  workflowName: string;
  assignedReviewerId: string;
  assignedReviewerName: string;
  summary: string;
  tags: string[];
  validationScore: number;
  validationChecks: ValidationCheck[];
  approvalHistory: ApprovalStep[];
  comments: DocumentComment[];
  localFileUrl?: string;
  localFileMime?: string;
  isLocalUpload?: boolean;
  metadata: {
    entityName: string;
    referenceNumber: string;
    jurisdiction: string;
    amount?: string;
    effectiveDate: string;
  };
}

export type WorkflowNodeKind =
  | "document_upload"
  | "data_validation"
  | "condition_check"
  | "ai_review"
  | "manager_approval"
  | "final_approval"
  | "document_rejection"
  | "notification";

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  kind: WorkflowNodeKind;
  description: string;
  assigneeRole?: RoleType;
  slaHours?: number;
  conditionExpression?: string;
  aiConfidenceThreshold?: number;
  notificationChannel?: "Email" | "Slack" | "Webhook" | "In-App";
  validationProfile?: string;
  autoEscalate?: boolean;
  executionState?: "idle" | "running" | "completed" | "skipped" | "failed";
}

export interface SerializedWorkflowNode {
  id: string;
  type: "workflowNode";
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface SerializedWorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  animated?: boolean;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  category: string;
  stages: number;
  documentsProcessed: number;
  successRate: number;
  avgTurnaroundHours: number;
  lastModified: string;
  status: "Active" | "Inactive";
  version: string;
  nodes: SerializedWorkflowNode[];
  edges: SerializedWorkflowEdge[];
}

export type AuditEventType =
  | "Document Uploaded"
  | "Validation Completed"
  | "Approval Requested"
  | "Reviewer Assigned"
  | "Document Approved"
  | "Document Rejected"
  | "Changes Requested"
  | "Comment Added"
  | "Document Deleted"
  | "Workflow Published"
  | "Workflow Updated"
  | "Member Invited"
  | "Role Updated"
  | "Settings Updated";

export interface AuditLogEntry {
  id: string;
  eventType: AuditEventType;
  actorId: string;
  actorName: string;
  actorRole: RoleType;
  actorInitials: string;
  documentId?: string;
  documentName?: string;
  workflowId?: string;
  workflowName?: string;
  description: string;
  timestamp: string;
  ipAddress: string;
  metadata?: Record<string, string>;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  department: string;
  role: RoleType;
  status: MemberStatus;
  lastActive: string;
  documentsReviewed: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  severity: "info" | "success" | "warning" | "danger";
  href?: string;
}

export interface UserPreferences {
  workspaceName: string;
  workspaceDomain: string;
  timezone: string;
  dateFormat: "MMM DD, YYYY" | "YYYY-MM-DD" | "DD/MM/YYYY";
  defaultRetentionDays: number;
  autoRunValidation: boolean;
  profileName: string;
  profileTitle: string;
  profileEmail: string;
  profileDepartment: string;
  notifyOnApprovalRequest: boolean;
  notifyOnRejection: boolean;
  notifyOnWorkflowError: boolean;
  notifyDigestFrequency: "Realtime" | "Daily" | "Weekly";
  density: "comfortable" | "compact";
  sidebarCollapsedByDefault: boolean;
  defaultTablePageSize: number;
  activeSimulatedRole: RoleType;
}

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export type DateRangePreset = "7d" | "30d" | "90d" | "12m";
