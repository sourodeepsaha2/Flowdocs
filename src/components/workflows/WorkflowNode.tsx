"use client";

import React, { memo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import {
  Bell,
  CheckCircle2,
  GitBranch,
  Loader2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkflowNodeData, WorkflowNodeKind } from "@/types";

export type FlowDocsNode = Node<WorkflowNodeData, "workflowNode">;

export interface NodeMetaConfig {
  title: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBg: string;
  accentText: string;
  borderAccent: string;
  defaultDescription: string;
}

export const WORKFLOW_NODE_META: Record<WorkflowNodeKind, NodeMetaConfig> = {
  document_upload: {
    title: "Document Upload",
    category: "Trigger",
    icon: UploadCloud,
    accentBg: "bg-[#EFF6FF]",
    accentText: "text-[#2563EB]",
    borderAccent: "border-t-[#2563EB]",
    defaultDescription: "Ingests PDFs or attachments from portal, email, or API.",
  },
  data_validation: {
    title: "Data Validation",
    category: "Verification",
    icon: ShieldCheck,
    accentBg: "bg-[#EFF6FF]",
    accentText: "text-[#1D4ED8]",
    borderAccent: "border-t-[#3B82F6]",
    defaultDescription: "Validates mandatory fields, schema, and regulatory rules.",
  },
  condition_check: {
    title: "Condition Check",
    category: "Branch Logic",
    icon: GitBranch,
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-600",
    borderAccent: "border-t-indigo-500",
    defaultDescription: "Evaluates rules and routes documents to True or False paths.",
  },
  ai_review: {
    title: "AI Review",
    category: "Intelligence",
    icon: Sparkles,
    accentBg: "bg-sky-50",
    accentText: "text-sky-600",
    borderAccent: "border-t-sky-500",
    defaultDescription: "Runs OCR extraction, anomaly detection, and risk scoring.",
  },
  manager_approval: {
    title: "Manager Approval",
    category: "Human Review",
    icon: UserCheck,
    accentBg: "bg-amber-50",
    accentText: "text-[#B45309]",
    borderAccent: "border-t-[#F59E0B]",
    defaultDescription: "Routes document to department manager with SLA timer.",
  },
  final_approval: {
    title: "Final Approval",
    category: "Sign-Off",
    icon: CheckCircle2,
    accentBg: "bg-emerald-50",
    accentText: "text-[#16A34A]",
    borderAccent: "border-t-[#16A34A]",
    defaultDescription: "Applies final enterprise approval seal and archives file.",
  },
  document_rejection: {
    title: "Document Rejection",
    category: "Exception",
    icon: XCircle,
    accentBg: "bg-red-50",
    accentText: "text-[#DC2626]",
    borderAccent: "border-t-[#EF4444]",
    defaultDescription: "Halts pipeline, records mandatory reason, and alerts owner.",
  },
  notification: {
    title: "Notification",
    category: "Action",
    icon: Bell,
    accentBg: "bg-slate-100",
    accentText: "text-[#0F172A]",
    borderAccent: "border-t-[#0F172A]",
    defaultDescription: "Dispatches Email, Slack, or Webhook alerts to stakeholders.",
  },
};

function WorkflowNodeComponent({ data, selected }: NodeProps<FlowDocsNode>) {
  const meta = WORKFLOW_NODE_META[data.kind] ?? WORKFLOW_NODE_META.data_validation;
  const Icon = meta.icon;
  const isCondition = data.kind === "condition_check";
  const isTrigger = data.kind === "document_upload";
  const execState = data.executionState ?? "idle";

  return (
    <div
      className={cn(
        "w-[238px] rounded-[12px] border border-t-[3px] bg-white transition-all duration-150",
        meta.borderAccent,
        selected
          ? "border-[#2563EB] shadow-[0_0_0_3px_rgba(37,99,235,0.16),0_8px_20px_-4px_rgba(15,23,42,0.12)]"
          : "border-[#E2E8F0] shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:border-[#94A3B8]",
        execState === "running" && "ring-2 ring-[#2563EB] ring-offset-2",
        execState === "completed" && "ring-2 ring-[#16A34A]/60"
      )}
    >
      {/* Target Handle (hidden on Document Upload trigger if desired, still allow inbound for flexibility unless trigger) */}
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!-left-[6px] !h-3 !w-3 !border-2 !border-white !bg-[#2563EB]"
        />
      )}

      {/* Header */}
      <div className="flex items-start gap-2.5 px-3.5 pt-3 pb-2">
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            meta.accentBg,
            meta.accentText
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              {meta.category}
            </span>
            {execState === "running" && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
            )}
            {execState === "completed" && (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
            )}
          </div>
          <p className="truncate text-[13px] font-semibold text-[#0F172A]">{data.label}</p>
        </div>
      </div>

      {/* Description */}
      <div className="px-3.5 pb-3">
        <p className="line-clamp-2 text-[11px] leading-relaxed text-[#64748B]">
          {data.description}
        </p>

        {/* Property chips */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {data.assigneeRole && (
            <span className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 text-[10px] font-medium text-[#334155]">
              Role: {data.assigneeRole}
            </span>
          )}
          {data.slaHours !== undefined && (
            <span className="rounded-md bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
              SLA {data.slaHours}h
            </span>
          )}
          {data.aiConfidenceThreshold !== undefined && (
            <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
              AI &ge; {data.aiConfidenceThreshold}%
            </span>
          )}
          {data.notificationChannel && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#334155]">
              Via {data.notificationChannel}
            </span>
          )}
          {data.validationProfile && (
            <span className="truncate max-w-full rounded-md bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
              {data.validationProfile}
            </span>
          )}
          {isCondition && data.conditionExpression && (
            <span className="truncate max-w-full rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700">
              {data.conditionExpression}
            </span>
          )}
        </div>
      </div>

      {/* Output Handles */}
      {isCondition ? (
        <>
          <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[10px] font-semibold rounded-b-[11px]">
            <span className="text-[#16A34A]">True Branch ↗</span>
            <span className="text-[#64748B]">False Branch ↘</span>
          </div>
          <Handle
            id="true"
            type="source"
            position={Position.Right}
            style={{ top: "36%" }}
            className="!-right-[6px] !h-3 !w-3 !border-2 !border-white !bg-[#16A34A]"
          />
          <Handle
            id="false"
            type="source"
            position={Position.Right}
            style={{ top: "70%" }}
            className="!-right-[6px] !h-3 !w-3 !border-2 !border-white !bg-[#64748B]"
          />
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Right}
          className="!-right-[6px] !h-3 !w-3 !border-2 !border-white !bg-[#2563EB]"
        />
      )}
    </div>
  );
}

export const WorkflowNode = memo(WorkflowNodeComponent);
