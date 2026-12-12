"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bell,
  Building2,
  Palette,
  RotateCcw,
  Save,
  User,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/utils";

type SettingsTab = "general" | "profile" | "notifications" | "appearance";

const generalSchema = z.object({
  workspaceName: z.string().min(2, "Workspace name is required"),
  workspaceDomain: z.string().min(4, "Domain is required"),
  timezone: z.string().min(2),
  dateFormat: z.enum(["MMM DD, YYYY", "YYYY-MM-DD", "DD/MM/YYYY"]),
  defaultRetentionDays: z.coerce.number().min(30).max(3650),
  autoRunValidation: z.boolean(),
});

const profileSchema = z.object({
  profileName: z.string().min(2, "Name is required"),
  profileTitle: z.string().min(2, "Title is required"),
  profileEmail: z.string().email("Valid email required"),
  profileDepartment: z.string().min(2),
});

type GeneralFormValues = z.infer<typeof generalSchema>;
type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const preferences = useFlowDocsStore((s) => s.preferences);
  const updatePreferences = useFlowDocsStore((s) => s.updatePreferences);
  const resetDemoData = useFlowDocsStore((s) => s.resetDemoData);

  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [resetOpen, setResetOpen] = useState(false);

  const generalForm = useForm<GeneralFormValues>({
    resolver: zodResolver(generalSchema),
    values: {
      workspaceName: preferences.workspaceName,
      workspaceDomain: preferences.workspaceDomain,
      timezone: preferences.timezone,
      dateFormat: preferences.dateFormat,
      defaultRetentionDays: preferences.defaultRetentionDays,
      autoRunValidation: preferences.autoRunValidation,
    },
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      profileName: preferences.profileName,
      profileTitle: preferences.profileTitle,
      profileEmail: preferences.profileEmail,
      profileDepartment: preferences.profileDepartment,
    },
  });

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "general", label: "General", icon: Building2 },
    { id: "profile", label: "Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Preferences"
        subtitle="Configure workspace governance, profile details, alerts, and display preferences. All settings persist locally."
        actions={
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#475569] shadow-sm transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Vertical Tab Selector */}
        <nav className="lg:col-span-3 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-control px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-[#475569] hover:bg-white hover:text-[#0F172A]"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Tab Content */}
        <div className="lg:col-span-9 rounded-card border border-[#E2E8F0] bg-white p-6 shadow-card">
          {activeTab === "general" && (
            <form
              onSubmit={generalForm.handleSubmit((vals) => updatePreferences(vals))}
              className="space-y-6"
            >
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">General Workspace Settings</h2>
                <p className="text-xs text-[#64748B]">
                  Core organization identity, retention policies, and regional date display.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    {...generalForm.register("workspaceName")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                  {generalForm.formState.errors.workspaceName && (
                    <p className="mt-1 text-xs text-[#EF4444]">
                      {generalForm.formState.errors.workspaceName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Workspace Domain
                  </label>
                  <input
                    type="text"
                    {...generalForm.register("workspaceDomain")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Timezone
                  </label>
                  <select
                    {...generalForm.register("timezone")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
                    <option value="America/Los_Angeles (UTC-8)">America/Los_Angeles (UTC-8)</option>
                    <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
                    <option value="Asia/Kolkata (UTC+5:30)">Asia/Kolkata (UTC+5:30)</option>
                    <option value="Asia/Singapore (UTC+8)">Asia/Singapore (UTC+8)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Date Format
                  </label>
                  <select
                    {...generalForm.register("dateFormat")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="MMM DD, YYYY">MMM DD, YYYY (Dec 12, 2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-12)</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY (12/12/2026)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Document Retention Policy (Days)
                  </label>
                  <input
                    type="number"
                    {...generalForm.register("defaultRetentionDays")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <input
                  type="checkbox"
                  {...generalForm.register("autoRunValidation")}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">
                    Automatically run schema & compliance validation on upload
                  </p>
                  <p className="text-xs text-[#64748B]">
                    When enabled, newly uploaded files enter Pending Approval immediately after
                    automated checks pass.
                  </p>
                </div>
              </label>

              <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
                >
                  <Save className="h-4 w-4" />
                  Save General Settings
                </button>
              </div>
            </form>
          )}

          {activeTab === "profile" && (
            <form
              onSubmit={profileForm.handleSubmit((vals) => updatePreferences(vals))}
              className="space-y-6"
            >
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">User Profile</h2>
                <p className="text-xs text-[#64748B]">
                  Changes update your greeting, avatar initials, and audit attribution across FlowDocs.
                </p>
              </div>

              <div className="flex items-center gap-4 rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <UserAvatar name={preferences.profileName} color="#2563EB" size="lg" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{preferences.profileName}</p>
                  <p className="text-xs text-[#64748B]">
                    {preferences.profileTitle} · {preferences.activeSimulatedRole}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    {...profileForm.register("profileName")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                  {profileForm.formState.errors.profileName && (
                    <p className="mt-1 text-xs text-[#EF4444]">
                      {profileForm.formState.errors.profileName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Job Title
                  </label>
                  <input
                    type="text"
                    {...profileForm.register("profileTitle")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    {...profileForm.register("profileEmail")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Department
                  </label>
                  <input
                    type="text"
                    {...profileForm.register("profileDepartment")}
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
                >
                  <Save className="h-4 w-4" />
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Notification Preferences</h2>
                <p className="text-xs text-[#64748B]">
                  Choose which orchestration alerts trigger immediate notifications in FlowDocs.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: "notifyOnApprovalRequest" as const,
                    title: "Approval Requests",
                    desc: "Alert me when a document enters my review queue or approaches SLA deadline.",
                  },
                  {
                    key: "notifyOnRejection" as const,
                    title: "Document Rejections & Anomalies",
                    desc: "Notify immediately when a document fails validation or is rejected by a reviewer.",
                  },
                  {
                    key: "notifyOnWorkflowError" as const,
                    title: "Workflow Pipeline Health",
                    desc: "Send alerts if a published workflow encounters routing exceptions or delays.",
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start justify-between gap-4 rounded-control border border-[#E2E8F0] p-4 transition-colors hover:bg-[#F8FAFC]"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferences[item.key]}
                      onChange={(e) => updatePreferences({ [item.key]: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                    />
                  </label>
                ))}
              </div>

              <div className="max-w-xs">
                <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  Summary Digest Frequency
                </label>
                <select
                  value={preferences.notifyDigestFrequency}
                  onChange={(e) =>
                    updatePreferences({
                      notifyDigestFrequency: e.target.value as "Realtime" | "Daily" | "Weekly",
                    })
                  }
                  className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="Realtime">Realtime alerts</option>
                  <option value="Daily">Daily morning digest</option>
                  <option value="Weekly">Weekly executive summary</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Appearance & Layout</h2>
                <p className="text-xs text-[#64748B]">
                  Customize information density, table pagination, and sidebar ergonomics.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#334155]">Interface Density</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["comfortable", "compact"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updatePreferences({ density: mode })}
                      className={cn(
                        "rounded-card border p-4 text-left transition-all",
                        preferences.density === mode
                          ? "border-[#2563EB] bg-[#EFF6FF]/60 ring-2 ring-[#2563EB]/15"
                          : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                      )}
                    >
                      <p className="text-sm font-semibold capitalize text-[#0F172A]">{mode}</p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {mode === "comfortable"
                          ? "Generous spacing ideal for executive reviews and presentations."
                          : "Higher row density for high-volume document triage."}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Default Documents per Table Page
                  </label>
                  <select
                    value={preferences.defaultTablePageSize}
                    onChange={(e) =>
                      updatePreferences({ defaultTablePageSize: Number(e.target.value) })
                    }
                    className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value={6}>6 rows per page</option>
                    <option value={8}>8 rows per page</option>
                    <option value={10}>10 rows per page</option>
                    <option value={15}>15 rows per page</option>
                  </select>
                </div>

                <label className="flex items-center gap-3 self-end rounded-control border border-[#E2E8F0] px-3.5 py-2">
                  <input
                    type="checkbox"
                    checked={preferences.sidebarCollapsedByDefault}
                    onChange={(e) =>
                      updatePreferences({ sidebarCollapsedByDefault: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span className="text-xs font-medium text-[#334155]">
                    Collapse sidebar by default
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset demo workspace data?"
        description="This restores all default sample documents, workflows, team members, preferences, and audit logs in localStorage."
        confirmLabel="Restore Defaults"
        variant="primary"
      />
    </div>
  );
}
