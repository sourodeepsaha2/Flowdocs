"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck,
  Maximize2,
  Minimize2,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn, downloadDocumentFile, formatDate, formatFileSize } from "@/lib/utils";
import type { DocumentItem } from "@/types";

interface PdfPreviewPanelProps {
  document: DocumentItem;
  onDownload?: () => void;
}

export function PdfPreviewPanel({ document: doc, onDownload }: PdfPreviewPanelProps) {
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(false);

  const totalPreviewPages = Math.max(3, Math.min(doc.pageCount, 5));

  const isLocalImage =
    Boolean(doc.localFileUrl) &&
    Boolean(doc.localFileMime?.startsWith("image/"));
  const isLocalPdf =
    Boolean(doc.localFileUrl) &&
    (doc.localFileMime === "application/pdf" || doc.name.toLowerCase().endsWith(".pdf"));

  const handleDownload = () => {
    downloadDocumentFile(doc);
    onDownload?.();
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-card",
        expanded && "fixed inset-4 z-50 shadow-2xl"
      )}
    >
      {/* Viewer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
            PDF
          </span>
          <span className="truncate text-xs font-semibold text-[#0F172A] max-w-[200px] sm:max-w-xs">
            {doc.name}
          </span>
          <span className="hidden text-xs text-[#64748B] sm:inline">
            ({formatFileSize(doc.fileSizeBytes)})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isLocalPdf && !isLocalImage && (
            <div className="mr-2 flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-1.5 py-0.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded p-1 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-xs font-medium text-[#334155] tabular-nums">
                {page} / {totalPreviewPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPreviewPages}
                onClick={() => setPage((p) => Math.min(totalPreviewPages, p + 1))}
                aria-label="Next page"
                className="rounded p-1 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {!isLocalPdf && (
            <div className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(75, z - 15))}
                aria-label="Zoom out"
                className="rounded p-1 text-[#475569] hover:bg-slate-100"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-xs font-medium text-[#334155] tabular-nums">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(130, z + 15))}
                aria-label="Zoom in"
                className="rounded p-1 text-[#475569] hover:bg-slate-100"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? "Exit fullscreen" : "Expand preview"}
            className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download document"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#2563EB]" />
            <span className="hidden sm:inline">Download</span>
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div
        className={cn(
          "overflow-auto bg-[#F1F5F9] p-5 sm:p-7",
          expanded ? "flex-1" : "h-[560px]"
        )}
      >
        {isLocalPdf && doc.localFileUrl ? (
          <iframe
            src={doc.localFileUrl}
            title={doc.name}
            className="h-full w-full rounded-lg border border-[#CBD5E1] bg-white shadow-sm"
          />
        ) : isLocalImage && doc.localFileUrl ? (
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={doc.localFileUrl}
              alt={doc.name}
              style={{ width: `${zoom}%`, maxWidth: "100%" }}
              className="rounded-lg border border-[#CBD5E1] bg-white shadow-md"
            />
          </div>
        ) : (
          /* High-fidelity enterprise document sheet preview */
          <div className="mx-auto flex justify-center">
            <div
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top center",
              }}
              className="w-full max-w-[660px] rounded-sm border border-[#CBD5E1] bg-white p-8 sm:p-10 shadow-md transition-transform"
            >
              {/* Letterhead */}
              <div className="flex items-start justify-between border-b-2 border-[#0F172A] pb-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                    {doc.type} · Enterprise Record
                  </p>
                  <h3 className="mt-1 text-lg font-bold tracking-tight text-[#0F172A]">
                    {doc.metadata.entityName}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Ref: {doc.metadata.referenceNumber} · Jurisdiction: {doc.metadata.jurisdiction}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    <ShieldCheck className="h-3 w-3" />
                    OCR Verified
                  </span>
                  <p className="mt-1.5 font-mono text-[11px] text-[#64748B]">ID: {doc.id}</p>
                </div>
              </div>

              {/* Page-specific body */}
              {page === 1 && (
                <div className="mt-6 space-y-5 text-xs leading-relaxed text-[#334155]">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]">
                      1. Executive Schedule Summary
                    </h4>
                    <p className="mt-2">{doc.summary}</p>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#E2E8F0]">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-[#E2E8F0]">
                        <tr className="bg-[#F8FAFC]">
                          <th className="w-44 px-3.5 py-2 font-semibold text-[#475569]">
                            Counterparty / Insured
                          </th>
                          <td className="px-3.5 py-2 font-medium text-[#0F172A]">
                            {doc.metadata.entityName}
                          </td>
                        </tr>
                        <tr>
                          <th className="px-3.5 py-2 font-semibold text-[#475569]">
                            Document Classification
                          </th>
                          <td className="px-3.5 py-2 text-[#0F172A]">{doc.type}</td>
                        </tr>
                        <tr className="bg-[#F8FAFC]">
                          <th className="px-3.5 py-2 font-semibold text-[#475569]">
                            Effective / Valuation Date
                          </th>
                          <td className="px-3.5 py-2 text-[#0F172A]">{doc.metadata.effectiveDate}</td>
                        </tr>
                        {doc.metadata.amount && (
                          <tr>
                            <th className="px-3.5 py-2 font-semibold text-[#475569]">
                              Declared Amount / Limit
                            </th>
                            <td className="px-3.5 py-2 font-semibold text-[#2563EB]">
                              {doc.metadata.amount}
                            </td>
                          </tr>
                        )}
                        <tr className="bg-[#F8FAFC]">
                          <th className="px-3.5 py-2 font-semibold text-[#475569]">
                            Orchestration Pipeline
                          </th>
                          <td className="px-3.5 py-2 text-[#0F172A]">{doc.workflowName}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]">
                      2. Automated Extraction Highlights
                    </h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[#475569]">
                      <li>
                        Document integrity validated on {formatDate(doc.createdAt)} with{" "}
                        <strong className="text-[#0F172A]">{doc.validationScore}%</strong> composite
                        rule compliance.
                      </li>
                      <li>
                        Primary accountable owner: <strong className="text-[#0F172A]">{doc.ownerName}</strong>{" "}
                        ({doc.ownerDepartment}).
                      </li>
                      <li>
                        Assigned reviewer: <strong className="text-[#0F172A]">{doc.assignedReviewerName}</strong>{" "}
                        subject to enterprise SLA controls.
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {page === 2 && (
                <div className="mt-6 space-y-5 text-xs leading-relaxed text-[#334155]">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]">
                      3. Regulatory & Compliance Attestations
                    </h4>
                    <p className="mt-2">
                      This record has been ingested under FlowDocs immutable document custody. All
                      field extractions, cross-reference verifications, and counterparty disclosures
                      are preserved for regulatory examination under SOC 2 Type II and ISO 27001
                      retention mandates.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {doc.validationChecks.map((check) => (
                      <div
                        key={check.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                      >
                        <div>
                          <p className="font-semibold text-[#0F172A]">{check.ruleName}</p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">{check.message}</p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                            check.status === "pass" && "bg-emerald-50 text-[#16A34A]",
                            check.status === "warning" && "bg-amber-50 text-[#B45309]",
                            check.status === "fail" && "bg-red-50 text-[#DC2626]"
                          )}
                        >
                          {check.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {page >= 3 && (
                <div className="mt-6 space-y-6 text-xs leading-relaxed text-[#334155]">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]">
                      4. Execution & Digital Custody Seal
                    </h4>
                    <p className="mt-2">
                      Electronic execution of this schedule constitutes binding approval within the
                      configured enterprise delegation of authority matrix.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-[#E2E8F0] p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Submitted By
                      </p>
                      <p className="mt-2 font-serif text-base italic text-[#0F172A]">
                        {doc.ownerName}
                      </p>
                      <div className="mt-2 border-t border-[#E2E8F0] pt-1.5 text-[11px] text-[#64748B]">
                        {doc.ownerDepartment} · {formatDate(doc.createdAt)}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/40 p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                        Designated Reviewer
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 font-semibold text-[#0F172A]">
                        <FileCheck className="h-4 w-4 text-[#2563EB]" />
                        {doc.assignedReviewerName}
                      </p>
                      <div className="mt-2 border-t border-[#BFDBFE] pt-1.5 text-[11px] text-[#475569]">
                        Current Status: <strong>{doc.status}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sheet Footer */}
              <div className="mt-10 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-[10px] text-[#94A3B8]">
                <span>FlowDocs Enterprise Custody · Confidential</span>
                <span>
                  Page {page} of {totalPreviewPages} ({doc.pageCount} total in source)
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
