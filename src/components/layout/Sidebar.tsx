"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  LayoutDashboard,
  ScrollText,
  Settings,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useFlowDocsStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useFlowDocsStore((s) => s.toggleSidebar);
  const mobileNavOpen = useFlowDocsStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useFlowDocsStore((s) => s.setMobileNavOpen);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const pendingCount = useFlowDocsStore(
    (s) => s.documents.filter((d) => d.status === "Pending Approval").length
  );

  const sections: NavSection[] = [
    {
      title: "WORKSPACE",
      items: [
        { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
        { label: "Documents", href: "/documents", icon: FileText },
        { label: "Approvals", href: "/approvals", icon: CheckSquare, badgeCount: pendingCount },
        { label: "Workflows", href: "/workflows", icon: Workflow },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        { label: "Audit Logs", href: "/audit-logs", icon: ScrollText },
        { label: "Analytics", href: "/analytics", icon: BarChart3 },
        { label: "Team & Roles", href: "/team", icon: Users },
      ],
    },
    {
      title: "SETTINGS",
      items: [
        { label: "Preferences", href: "/settings", icon: Settings },
        { label: "Help & Support", href: "/help", icon: HelpCircle },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard" || pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderSidebarInner = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-white">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-[#E2E8F0]",
            isCompact ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Link
            href="/dashboard"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 4.5C6 3.67157 6.67157 3 7.5 3H14.2L19 7.8V19.5C19 20.3284 18.3284 21 17.5 21H7.5C6.67157 21 6 20.3284 6 19.5V4.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 3V8H19"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 13H15.5M9.5 16.5H13.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-bold tracking-tight text-[#0F172A]">
                    FlowDocs
                  </span>
                  <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                    PRO
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#64748B]">
                  Document Intelligence Platform
                </p>
              </div>
            )}
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {sections.map((section) => (
            <div key={section.title}>
              {!isCompact ? (
                <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {section.title}
                </p>
              ) : (
                <div className="mx-auto mb-2 h-px w-6 bg-[#E2E8F0]" />
              )}

              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <li key={item.href} className="relative group/nav">
                      <Link
                        href={item.href}
                        onClick={() => isMobile && setMobileNavOpen(false)}
                        className={cn(
                          "relative flex items-center rounded-control text-sm font-medium transition-all duration-150",
                          isCompact ? "justify-center p-2.5" : "justify-between px-2.5 py-2",
                          active
                            ? "bg-[#EFF6FF] text-[#2563EB]"
                            : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                        )}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#2563EB]" />
                        )}
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-[18px] w-[18px] shrink-0 transition-colors",
                              active
                                ? "text-[#2563EB]"
                                : "text-[#64748B] group-hover/nav:text-[#0F172A]"
                            )}
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </span>

                        {!isCompact && item.badgeCount !== undefined && item.badgeCount > 0 && (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                              active
                                ? "bg-[#2563EB] text-white"
                                : "bg-[#EFF6FF] text-[#2563EB]"
                            )}
                          >
                            {item.badgeCount}
                          </span>
                        )}

                        {isCompact && item.badgeCount !== undefined && item.badgeCount > 0 && (
                          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#2563EB] ring-2 ring-white" />
                        )}
                      </Link>

                      {/* Tooltip when collapsed */}
                      {isCompact && (
                        <div className="pointer-events-none fixed left-[76px] z-50 hidden -translate-y-8 whitespace-nowrap rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg group-hover/nav:block">
                          {item.label}
                          {item.badgeCount !== undefined && item.badgeCount > 0
                            ? ` (${item.badgeCount})`
                            : ""}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Collapse Button (Desktop only) */}
        {!isMobile && (
          <div className="border-t border-[#E2E8F0] px-3 py-2">
            <button
              type="button"
              onClick={toggleSidebar}
              className={cn(
                "flex w-full items-center rounded-control px-2.5 py-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]",
                isCompact ? "justify-center" : "justify-between"
              )}
              title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            >
              {!isCompact && <span>Collapse navigation</span>}
              {isCompact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>
        )}

        {/* Bottom User Profile */}
        <div className="border-t border-[#E2E8F0] p-3">
          <Link
            href="/settings"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className={cn(
              "flex items-center rounded-control p-2 transition-colors hover:bg-[#F8FAFC]",
              isCompact ? "justify-center" : "gap-2.5"
            )}
            title={isCompact ? `${preferences.profileName} (${preferences.activeSimulatedRole})` : undefined}
          >
            <UserAvatar name={preferences.profileName} color="#2563EB" size="md" />
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#0F172A]">
                  {preferences.profileName}
                </p>
                <p className="truncate text-xs text-[#64748B]">
                  {preferences.activeSimulatedRole} · {preferences.profileDepartment}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200",
          collapsed ? "lg:w-[72px]" : "lg:w-[252px]"
        )}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col border-r border-[#E2E8F0] bg-white shadow-2xl">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}
    </>
  );
}
