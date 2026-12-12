"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Filter,
  FolderOpen,
  LayoutGrid,
  List,
  Trash2,
  Upload,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { getPermissionsForRole } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { DocumentCard } from "@/components/ui/DocumentCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, downloadDocumentFile, formatDate, formatFileSize } from "@/lib/utils";
import type { DocumentItem, DocumentStatus, DocumentType } from "@/types";

const STATUS_OPTIONS: DocumentStatus[] = [
  "Draft",
  "Processing",
  "Pending Approval",
  "Approved",
  "Rejected",
];

const TYPE_OPTIONS: DocumentType[] = [
  "Insurance Policy",
  "KYC Verification",
  "Loan Application",
  "Financial Statement",
  "Claim Settlement",
  "Vendor Agreement",
  "Compliance Report",
  "Tax Filing",
];

type SortOrder = "latest" | "oldest" | "name";
type DateFilter = "all" | "today" | "7d" | "30d";

export default function DocumentsPage() {
  const router = useRouter();
  const documents = useFlowDocsStore((s) => s.documents);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const setUploadModalOpen = useFlowDocsStore((s) => s.setUploadModalOpen);
  const deleteDocuments = useFlowDocsStore((s) => s.deleteDocuments);
  const updateDocumentStatus = useFlowDocsStore((s) => s.updateDocumentStatus);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const permissions = getPermissionsForRole(preferences.activeSimulatedRole);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortBy, setSortBy] = useState<SortOrder>("latest");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);

  const pageSize = viewMode === "grid" ? 9 : Math.max(5, preferences.defaultTablePageSize || 6);

  const filteredDocuments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const referenceNow = new Date("2026-12-12T23:59:59+05:30").getTime();

    const filtered = documents.filter((doc) => {
      if (statusFilter !== "all" && doc.status !== statusFilter) return false;
      if (typeFilter !== "all" && doc.type !== typeFilter) return false;

      if (dateFilter !== "all") {
        const createdMs = new Date(doc.createdAt).getTime();
        const ageDays = (referenceNow - createdMs) / (1000 * 60 * 60 * 24);
        if (dateFilter === "today" && ageDays > 1.2) return false;
        if (dateFilter === "7d" && ageDays > 7) return false;
        if (dateFilter === "30d" && ageDays > 30) return false;
      }

      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.id.toLowerCase().includes(q) ||
        doc.ownerName.toLowerCase().includes(q) ||
        doc.type.toLowerCase().includes(q) ||
        doc.metadata.entityName.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortBy === "latest" ? timeB - timeA : timeA - timeB;
    });
  }, [documents, search, statusFilter, typeFilter, dateFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedDocs = filteredDocuments.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const pageIds = paginatedDocs.map((d) => d.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleBulkApprove = () => {
    if (!permissions.canApproveDocuments) {
      addToast(
        "Permission restricted",
        `Role "${preferences.activeSimulatedRole}" cannot approve documents (simulated UI rule).`,
        "warning"
      );
      return;
    }
    selectedIds.forEach((id) => updateDocumentStatus(id, "Approved", { stageName: "Bulk Approval" }));
    setSelectedIds([]);
  };

  const handleDownload = (doc: DocumentItem) => {
    downloadDocumentFile(doc);
    addToast("Download started", `Downloading ${doc.name}`, "info");
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
    setDateFilter("all");
    setSortBy("latest");
    setPage(1);
  };

  const hasActiveFilters =
    search !== "" || statusFilter !== "all" || typeFilter !== "all" || dateFilter !== "all";

  const columns: DataTableColumn<DocumentItem>[] = [
    {
      key: "name",
      header: "Document Name",
      cell: (doc) => (
        <div className="flex items-center gap-3 min-w-[210px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <Link
              href={`/documents/${doc.id}`}
              onClick={(e) => e.stopPropagation()}
              className="block truncate font-medium text-[#0F172A] hover:text-[#2563EB]"
            >
              {doc.name}
            </Link>
            <p className="truncate text-xs text-[#64748B]">
              {formatFileSize(doc.fileSizeBytes)} · {doc.pageCount} pages
              {doc.isLocalUpload && (
                <span className="ml-1.5 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                  Local File
                </span>
              )}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "id",
      header: "Document ID",
      cell: (doc) => <span className="font-mono text-xs font-medium text-[#475569]">{doc.id}</span>,
    },
    {
      key: "type",
      header: "Type",
      cell: (doc) => (
        <span className="text-xs font-medium text-[#334155] whitespace-nowrap">{doc.type}</span>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      cell: (doc) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <UserAvatar name={doc.ownerName} size="xs" />
          <div>
            <p className="text-sm font-medium text-[#0F172A]">{doc.ownerName}</p>
            <p className="text-[11px] text-[#64748B]">{doc.ownerDepartment}</p>
          </div>
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Created Date",
      cell: (doc) => (
        <span className="text-xs text-[#64748B] whitespace-nowrap tabular-nums">
          {formatDate(doc.createdAt, preferences.dateFormat)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (doc) => <StatusBadge status={doc.status} />,
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      headerClassName: "text-right",
      className: "text-right",
      cell: (doc) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href={`/documents/${doc.id}`}
            title="View document workspace"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => handleDownload(doc)}
            title="Download file"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!permissions.canDeleteDocuments}
            onClick={() => setDeleteTargetIds([doc.id])}
            title={
              permissions.canDeleteDocuments
                ? "Delete document"
                : `Role "${preferences.activeSimulatedRole}" cannot delete documents`
            }
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#EF4444] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Manage, monitor and organize enterprise documents."
        badge={
          <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] tabular-nums">
            {filteredDocuments.length} files
          </span>
        }
        actions={
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            <Upload className="h-4 w-4" />
            Upload Document
          </button>
        }
      />

      {/* Toolbar: Search, Filters, Sort, View Toggle */}
      <div className="flex flex-col gap-3 rounded-card border border-[#E2E8F0] bg-white p-4 shadow-card">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search name, ID, owner..."
              className="w-full sm:w-60"
            />

            <FilterDropdown
              label="Status"
              value={statusFilter}
              icon={<Filter className="h-3.5 w-3.5" />}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { label: "All Statuses", value: "all", count: documents.length },
                ...STATUS_OPTIONS.map((st) => ({
                  label: st,
                  value: st,
                  count: documents.filter((d) => d.status === st).length,
                })),
              ]}
            />

            <FilterDropdown
              label="Type"
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              options={[
                { label: "All Types", value: "all" },
                ...TYPE_OPTIONS.map((t) => ({
                  label: t,
                  value: t,
                  count: documents.filter((d) => d.type === t).length,
                })),
              ]}
            />

            <FilterDropdown
              label="Date"
              value={dateFilter}
              icon={<Calendar className="h-3.5 w-3.5" />}
              onChange={(val) => {
                setDateFilter(val as DateFilter);
                setPage(1);
              }}
              options={[
                { label: "Any time", value: "all" },
                { label: "Today", value: "today" },
                { label: "Last 7 days", value: "7d" },
                { label: "Last 30 days", value: "30d" },
              ]}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] px-1.5"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FilterDropdown
              label="Sort"
              value={sortBy}
              icon={<ArrowUpDown className="h-3.5 w-3.5" />}
              onChange={(val) => setSortBy(val as SortOrder)}
              options={[
                { label: "Latest first", value: "latest" },
                { label: "Oldest first", value: "oldest" },
                { label: "Name (A–Z)", value: "name" },
              ]}
            />

            <div className="flex items-center rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-label="Table view"
                className={cn(
                  "rounded-md p-1.5 transition-colors",
                  viewMode === "table"
                    ? "bg-white text-[#2563EB] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={cn(
                  "rounded-md p-1.5 transition-colors",
                  viewMode === "grid"
                    ? "bg-white text-[#2563EB] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bulk Selection Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5">
            <p className="text-sm font-medium text-[#1D4ED8]">
              {selectedIds.length} document{selectedIds.length === 1 ? "" : "s"} selected
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBulkApprove}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-[#16A34A] transition-colors hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve Selected
              </button>
              <button
                type="button"
                disabled={!permissions.canDeleteDocuments}
                onClick={() => setDeleteTargetIds(selectedIds)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-[#EF4444] transition-colors hover:bg-red-50 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
              >
                Deselect
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table or Grid View */}
      {filteredDocuments.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" />}
          title="No matching documents found"
          description="Try adjusting your search query or filters, or upload a new enterprise document to start an automation pipeline."
          action={
            <div className="flex items-center gap-2.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
              >
                <Upload className="h-4 w-4" />
                Upload Document
              </button>
            </div>
          }
        />
      ) : viewMode === "table" ? (
        <DataTable
          data={paginatedDocs}
          columns={columns}
          keyExtractor={(d) => d.id}
          onRowClick={(d) => router.push(`/documents/${d.id}`)}
          selectable
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredDocuments.length}
          pageSize={pageSize}
          onPageChange={setPage}
          compact={preferences.density === "compact"}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                selected={selectedIds.includes(doc.id)}
                onToggleSelect={() => handleToggleSelect(doc.id)}
                onDownload={() => handleDownload(doc)}
                onDelete={
                  permissions.canDeleteDocuments ? () => setDeleteTargetIds([doc.id]) : undefined
                }
                dateFormat={preferences.dateFormat}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-card border border-[#E2E8F0] bg-white px-4 py-3">
              <p className="text-xs text-[#64748B]">
                Page <span className="font-semibold text-[#0F172A]">{safePage}</span> of{" "}
                <span className="font-semibold text-[#0F172A]">{totalPages}</span>
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-45"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-45"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(deleteTargetIds && deleteTargetIds.length > 0)}
        onClose={() => setDeleteTargetIds(null)}
        onConfirm={() => {
          if (deleteTargetIds) {
            deleteDocuments(deleteTargetIds);
            setSelectedIds((prev) => prev.filter((id) => !deleteTargetIds.includes(id)));
          }
        }}
        title={
          deleteTargetIds && deleteTargetIds.length > 1
            ? `Delete ${deleteTargetIds.length} documents?`
            : "Delete document?"
        }
        description="This action removes the selected file(s) from the active document repository and appends a deletion record to the enterprise audit log."
        confirmLabel="Delete Permanently"
        variant="danger"
      />
    </div>
  );
}
