"use client";

import React, { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { cn, formatFileSize } from "@/lib/utils";
import type { DocumentType, PriorityLevel } from "@/types";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".xlsx", ".csv", ".png", ".jpg", ".jpeg"];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const DOCUMENT_TYPES: DocumentType[] = [
  "Insurance Policy",
  "KYC Verification",
  "Loan Application",
  "Financial Statement",
  "Claim Settlement",
  "Vendor Agreement",
  "Compliance Report",
  "Tax Filing",
];

const PRIORITIES: PriorityLevel[] = ["Critical", "High", "Medium", "Low"];

const uploadSchema = z.object({
  type: z.enum([
    "Insurance Policy",
    "KYC Verification",
    "Loan Application",
    "Financial Statement",
    "Claim Settlement",
    "Vendor Agreement",
    "Compliance Report",
    "Tax Filing",
  ]),
  workflowId: z.string().min(1, "Select a workflow"),
  priority: z.enum(["Critical", "High", "Medium", "Low"]),
  entityName: z.string().min(2, "Counterparty or entity name is required"),
  summary: z.string().max(400, "Summary must be under 400 characters").optional(),
});

type UploadFormValues = z.infer<typeof uploadSchema>;

interface QueuedFile {
  id: string;
  file: File;
  progress: number;
  status: "ready" | "uploading" | "done";
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    // Only embed Data URLs under 1.2 MB so localStorage remains fast; larger files use session Object URL
    if (file.size > 1_200_000) {
      resolve(URL.createObjectURL(file));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export function UploadDocumentModal() {
  const open = useFlowDocsStore((s) => s.uploadModalOpen);
  const setOpen = useFlowDocsStore((s) => s.setUploadModalOpen);
  const workflows = useFlowDocsStore((s) => s.workflows);
  const addDocument = useFlowDocsStore((s) => s.addDocument);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      type: "Insurance Policy",
      workflowId: workflows[0]?.id ?? "wf-claim-proc",
      priority: "High",
      entityName: "",
      summary: "",
    },
  });

  const validateAndAddFiles = (incoming: FileList | File[]) => {
    setFileError(null);
    const list = Array.from(incoming);
    const valid: QueuedFile[] = [];
    const rejectedMessages: string[] = [];

    for (const file of list) {
      const lower = file.name.toLowerCase();
      const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        rejectedMessages.push(`${file.name}: unsupported file type`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        rejectedMessages.push(`${file.name}: exceeds 25 MB limit`);
        continue;
      }
      valid.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        progress: 0,
        status: "ready",
      });
    }

    if (rejectedMessages.length > 0) {
      setFileError(rejectedMessages.join(" · "));
    }
    if (valid.length > 0) {
      setQueuedFiles((prev) => [...prev, ...valid]);
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    setQueuedFiles([]);
    setFileError(null);
    reset();
    setOpen(false);
  };

  const onSubmit = async (values: UploadFormValues) => {
    if (queuedFiles.length === 0) {
      setFileError("Please attach at least one document file to upload.");
      return;
    }

    setIsUploading(true);
    setFileError(null);

    for (let i = 0; i < queuedFiles.length; i++) {
      const current = queuedFiles[i];
      setQueuedFiles((prev) =>
        prev.map((q) => (q.id === current.id ? { ...q, status: "uploading", progress: 25 } : q))
      );
      await new Promise((r) => setTimeout(r, 180));

      setQueuedFiles((prev) =>
        prev.map((q) => (q.id === current.id ? { ...q, progress: 70 } : q))
      );
      const localFileUrl = await readFileAsDataUrl(current.file);
      await new Promise((r) => setTimeout(r, 220));

      addDocument({
        name: current.file.name,
        type: values.type,
        fileSizeBytes: current.file.size,
        workflowId: values.workflowId,
        priority: values.priority,
        entityName: values.entityName,
        summary: values.summary ?? "",
        localFileUrl,
        localFileMime: current.file.type || "application/pdf",
      });

      setQueuedFiles((prev) =>
        prev.map((q) => (q.id === current.id ? { ...q, status: "done", progress: 100 } : q))
      );
    }

    addToast(
      queuedFiles.length === 1 ? "Document uploaded" : `${queuedFiles.length} documents uploaded`,
      "Automated schema validation and workflow routing completed.",
      "success"
    );

    await new Promise((r) => setTimeout(r, 320));
    setIsUploading(false);
    setQueuedFiles([]);
    reset();
    setOpen(false);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Upload Enterprise Documents"
      description="Ingest one or more files into an automated validation and approval pipeline."
      size="lg"
      footer={
        <>
          <button
            type="button"
            disabled={isUploading}
            onClick={handleClose}
            className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="upload-document-form"
            disabled={isUploading}
            className="inline-flex items-center gap-2 rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isUploading
              ? "Uploading & Validating..."
              : `Upload ${queuedFiles.length > 0 ? `(${queuedFiles.length})` : "Documents"}`}
          </button>
        </>
      }
    >
      <form id="upload-document-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) validateAndAddFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed px-6 py-7 text-center transition-all",
            dragging
              ? "border-[#2563EB] bg-[#EFF6FF]"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#3B82F6] hover:bg-[#EFF6FF]/40"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ALLOWED_EXTENSIONS.join(",")}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) validateAndAddFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-[#0F172A]">
            Drop files here or <span className="text-[#2563EB] underline">browse computer</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Supports PDF, DOCX, XLSX, CSV, PNG, JPG up to 25 MB each · Multi-file upload enabled
          </p>
        </div>

        {fileError && (
          <div className="flex items-center gap-2 rounded-control border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {/* Queued Files List */}
        {queuedFiles.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Selected Files ({queuedFiles.length})
            </p>
            <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
              {queuedFiles.map((item) => (
                <div
                  key={item.id}
                  className="rounded-control border border-[#E2E8F0] bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-[#2563EB]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0F172A]">
                          {item.file.name}
                        </p>
                        <p className="text-xs text-[#64748B]">{formatFileSize(item.file.size)}</p>
                      </div>
                    </div>

                    {item.status === "done" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    ) : !isUploading ? (
                      <button
                        type="button"
                        onClick={() =>
                          setQueuedFiles((prev) => prev.filter((q) => q.id !== item.id))
                        }
                        className="rounded p-1 text-[#94A3B8] hover:bg-red-50 hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#2563EB] tabular-nums">
                        {item.progress}%
                      </span>
                    )}
                  </div>

                  {item.status !== "ready" && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-200",
                          item.status === "done" ? "bg-[#16A34A]" : "bg-[#2563EB]"
                        )}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadata fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Document Type
            </label>
            <select
              {...register("type")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Orchestration Workflow
            </label>
            <select
              {...register("workflowId")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              {workflows.map((wf) => (
                <option key={wf.id} value={wf.id}>
                  {wf.name}
                </option>
              ))}
            </select>
            {errors.workflowId && (
              <p className="mt-1 text-xs text-[#EF4444]">{errors.workflowId.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Counterparty / Entity Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Meridian Financial Holdings"
              {...register("entityName")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {errors.entityName && (
              <p className="mt-1 text-xs text-[#EF4444]">{errors.entityName.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Priority</label>
            <select
              {...register("priority")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            Summary / Processing Notes
          </label>
          <textarea
            rows={2}
            placeholder="Optional context for reviewers or automated validation engine..."
            {...register("summary")}
            className="w-full rounded-control border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {errors.summary && (
            <p className="mt-1 text-xs text-[#EF4444]">{errors.summary.message}</p>
          )}
        </div>
      </form>
    </Modal>
  );
}
