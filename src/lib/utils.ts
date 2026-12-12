import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DocumentItem } from "@/types";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(
  isoString: string,
  format: "MMM DD, YYYY" | "YYYY-MM-DD" | "DD/MM/YYYY" = "MMM DD, YYYY"
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const year = date.getFullYear();
  const monthIdx = date.getMonth();
  const day = String(date.getDate()).padStart(2, "0");
  const monthNum = String(monthIdx + 1).padStart(2, "0");
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  if (format === "YYYY-MM-DD") return `${year}-${monthNum}-${day}`;
  if (format === "DD/MM/YYYY") return `${day}/${monthNum}/${year}`;
  return `${monthNames[monthIdx]} ${Number(day)}, ${year}`;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} · ${displayHour}:${minutes} ${period}`;
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date("2026-12-12T16:45:00+05:30");
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(isoString);
}

export function generateId(prefix: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = Date.now().toString(36).slice(-3).toUpperCase();
  return `${prefix}-${rand}${suffix}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (value: string | number) => {
    const str = String(value ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a minimal valid single-page PDF file for sample documents so
 * "Download" produces a real openable PDF even for built-in mock files,
 * while locally uploaded files download their exact original bytes.
 */
export function downloadDocumentFile(doc: DocumentItem): void {
  if (doc.localFileUrl) {
    const link = document.createElement("a");
    link.href = doc.localFileUrl;
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  const sanitizePdfText = (text: string) =>
    text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const lines = [
    `FlowDocs Enterprise Document Record`,
    `------------------------------------------------------------`,
    `Document Name: ${doc.name}`,
    `Document ID: ${doc.id}`,
    `Document Type: ${doc.type}`,
    `Status: ${doc.status}`,
    `Owner: ${doc.ownerName} (${doc.ownerDepartment})`,
    `Entity: ${doc.metadata.entityName}`,
    `Reference Number: ${doc.metadata.referenceNumber}`,
    `Jurisdiction: ${doc.metadata.jurisdiction}`,
    `Effective Date: ${doc.metadata.effectiveDate}`,
    doc.metadata.amount ? `Declared Value: ${doc.metadata.amount}` : `Workflow: ${doc.workflowName}`,
    `Validation Score: ${doc.validationScore}%`,
    `Assigned Reviewer: ${doc.assignedReviewerName}`,
    `Summary: ${doc.summary.slice(0, 90)}`,
  ];

  let streamContent = "BT\n/F1 16 Tf\n50 760 Td\n";
  lines.forEach((line, idx) => {
    if (idx === 1) {
      streamContent += "/F1 10 Tf\n";
    }
    streamContent += `(${sanitizePdfText(line)}) Tj\n0 -20 Td\n`;
  });
  streamContent += "ET\n";

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
  );
  objects.push(
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`
  );
  objects.push(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = doc.name.endsWith(".pdf") ? doc.name : `${doc.name}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
