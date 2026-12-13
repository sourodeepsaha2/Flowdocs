"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckCheck,
  ChevronRight,
  FileText,
  HelpCircle,
  Menu,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Upload,
  Users,
  Workflow,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn, formatRelativeTime } from "@/lib/utils";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Overview",
  documents: "Documents",
  approvals: "Approvals",
  workflows: "Workflows",
  builder: "Visual Builder",
  "audit-logs": "Audit Logs",
  analytics: "Analytics",
  team: "Team & Roles",
  settings: "Preferences",
  help: "Help & Support",
};

const QUICK_ROUTES = [
  { label: "Overview Dashboard", href: "/dashboard", keywords: "home kpi overview" },
  { label: "Documents Repository", href: "/documents", keywords: "files pdf upload" },
  { label: "Approvals Queue", href: "/approvals", keywords: "review signoff pending" },
  { label: "Workflows Directory", href: "/workflows", keywords: "pipelines automation" },
  { label: "Visual Workflow Builder", href: "/workflows/builder", keywords: "canvas nodes editor" },
  { label: "Audit Logs", href: "/audit-logs", keywords: "compliance history timeline" },
  { label: "Analytics Dashboard", href: "/analytics", keywords: "charts metrics sla" },
  { label: "Team & Roles", href: "/team", keywords: "users permissions rbac" },
  { label: "Preferences", href: "/settings", keywords: "config profile appearance" },
];

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();

  const documents = useFlowDocsStore((s) => s.documents);
  const workflows = useFlowDocsStore((s) => s.workflows);
  const notifications = useFlowDocsStore((s) => s.notifications);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const setMobileNavOpen = useFlowDocsStore((s) => s.setMobileNavOpen);
  const setUploadModalOpen = useFlowDocsStore((s) => s.setUploadModalOpen);
  const markNotificationRead = useFlowDocsStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useFlowDocsStore((s) => s.markAllNotificationsRead);
  const resetDemoData = useFlowDocsStore((s) => s.resetDemoData);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node))
        setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const breadcrumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) return [{ label: "Overview", href: "/dashboard" }];

    return segments.map((seg, idx) => {
      const href = `/${segments.slice(0, idx + 1).join("/")}`;
      if (segments[idx - 1] === "documents") {
        const doc = documents.find((d) => d.id === seg);
        return { label: doc ? doc.name : seg, href };
      }
      return { label: SEGMENT_LABELS[seg] ?? seg, href };
    });
  }, [pathname, documents]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return { docs: [], wfs: [], pages: QUICK_ROUTES.slice(0, 5) };
    }
    return {
      docs: documents
        .filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.id.toLowerCase().includes(q) ||
            d.type.toLowerCase().includes(q) ||
            d.ownerName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      wfs: workflows
        .filter(
          (w) =>
            w.name.toLowerCase().includes(q) ||
            w.category.toLowerCase().includes(q)
        )
        .slice(0, 3),
      pages: QUICK_ROUTES.filter(
        (r) => r.label.toLowerCase().includes(q) || r.keywords.includes(q)
      ).slice(0, 3),
    };
  }, [searchQuery, documents, workflows]);

  const hasResults =
    searchResults.docs.length > 0 ||
    searchResults.wfs.length > 0 ||
    searchResults.pages.length > 0;

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur sm:px-6">
      {/* Left: Mobile menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-[#475569] hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm sm:flex min-w-0">
          <Link
            href="/dashboard"
            className="text-[#64748B] transition-colors hover:text-[#0F172A] shrink-0"
          >
            FlowDocs
          </Link>
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.href}>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1]" />
                {isLast ? (
                  <span className="truncate font-semibold text-[#0F172A] max-w-[240px]">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="truncate text-[#64748B] transition-colors hover:text-[#0F172A]"
                  >
                    {crumb.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right: Search, Notifications, Help, Avatar, Primary Action */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search documents, workflows..."
            className="h-9 w-64 rounded-control border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-12 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:w-80 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {!searchQuery && (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#64748B]">
              ⌘K
            </kbd>
          )}

          {searchOpen && (
            <div className="absolute right-0 mt-2 w-96 rounded-card border border-[#E2E8F0] bg-white p-2 shadow-dropdown">
              {!hasResults ? (
                <p className="px-3 py-6 text-center text-sm text-[#64748B]">
                  No documents, workflows, or pages match &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.docs.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Documents
                      </p>
                      {searchResults.docs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            router.push(`/documents/${doc.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F8FAFC]"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#0F172A]">
                              {doc.name}
                            </p>
                            <p className="truncate text-xs text-[#64748B]">
                              {doc.id} · {doc.type} · {doc.status}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.wfs.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Workflows
                      </p>
                      {searchResults.wfs.map((wf) => (
                        <button
                          key={wf.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            router.push(`/workflows/builder?id=${wf.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F8FAFC]"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A]">
                            <Workflow className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#0F172A]">{wf.name}</p>
                            <p className="truncate text-xs text-[#64748B]">
                              {wf.category} · {wf.stages} stages · {wf.status}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.pages.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        {searchQuery.trim() ? "Matching Pages" : "Quick Navigation"}
                      </p>
                      {searchResults.pages.map((page) => (
                        <button
                          key={page.href}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            router.push(page.href);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-[#334155] transition-colors hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                        >
                          <span className="font-medium">{page.label}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Upload Document Primary Action */}
        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-control bg-[#2563EB] px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] active:scale-[0.99]"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">Upload Document</span>
          <span className="sm:hidden">Upload</span>
        </button>

        {/* Notifications Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-control border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-card border border-[#E2E8F0] bg-white shadow-dropdown">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">Notifications</p>
                  <p className="text-xs text-[#64748B]">
                    {unreadCount} unread update{unreadCount === 1 ? "" : "s"}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
                {notifications.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      setNotifOpen(false);
                      if (item.href) router.push(item.href);
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]",
                      !item.read && "bg-[#EFF6FF]/40"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        item.severity === "success" && "bg-[#16A34A]",
                        item.severity === "warning" && "bg-[#F59E0B]",
                        item.severity === "danger" && "bg-[#EF4444]",
                        item.severity === "info" && "bg-[#2563EB]"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0F172A]">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[#94A3B8]">
                        {formatRelativeTime(item.timestamp)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Help Icon */}
        <Link
          href="/help"
          title="Help & Documentation"
          aria-label="Help and Support"
          className="hidden sm:flex h-9 w-9 items-center justify-center rounded-control border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
        >
          <HelpCircle className="h-4 w-4" />
        </Link>

        {/* User Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 rounded-control border border-transparent p-1 transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC]"
          >
            <UserAvatar name={preferences.profileName} color="#2563EB" size="md" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-card border border-[#E2E8F0] bg-white p-1.5 shadow-dropdown">
              <div className="border-b border-[#E2E8F0] px-3 py-2.5">
                <p className="text-sm font-semibold text-[#0F172A]">{preferences.profileName}</p>
                <p className="truncate text-xs text-[#64748B]">{preferences.profileEmail}</p>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                  <Shield className="h-3 w-3" />
                  {preferences.activeSimulatedRole} (Simulated)
                </span>
              </div>

              <div className="py-1">
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Settings className="h-4 w-4 text-[#64748B]" />
                  Preferences & Profile
                </Link>
                <Link
                  href="/team"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Users className="h-4 w-4 text-[#64748B]" />
                  Team & Roles
                </Link>
                <Link
                  href="/help"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <HelpCircle className="h-4 w-4 text-[#64748B]" />
                  Help & Support
                </Link>
              </div>

              <div className="border-t border-[#E2E8F0] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
