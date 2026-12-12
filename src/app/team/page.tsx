"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Check,
  Info,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { getPermissionsForRole, ROLE_PERMISSIONS } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { RoleType, TeamMember } from "@/types";

const ROLES: RoleType[] = ["Administrator", "Manager", "Reviewer", "Employee"];
const DEPARTMENTS = [
  "Operations",
  "Underwriting",
  "Risk & Compliance",
  "Credit & Lending",
  "Legal & Procurement",
  "Claims Operations",
  "Finance",
];

const inviteSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid corporate email address"),
  department: z.string().min(2, "Select a department"),
  role: z.enum(["Administrator", "Manager", "Reviewer", "Employee"]),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export default function TeamPage() {
  const teamMembers = useFlowDocsStore((s) => s.teamMembers);
  const preferences = useFlowDocsStore((s) => s.preferences);
  const inviteMember = useFlowDocsStore((s) => s.inviteMember);
  const updateMemberRole = useFlowDocsStore((s) => s.updateMemberRole);
  const toggleMemberStatus = useFlowDocsStore((s) => s.toggleMemberStatus);
  const removeMember = useFlowDocsStore((s) => s.removeMember);
  const updatePreferences = useFlowDocsStore((s) => s.updatePreferences);

  const permissions = getPermissionsForRole(preferences.activeSimulatedRole);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      name: "",
      email: "",
      department: "Risk & Compliance",
      role: "Reviewer",
    },
  });

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teamMembers.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  }, [teamMembers, search, roleFilter]);

  const onInviteSubmit = (values: InviteFormValues) => {
    inviteMember(values);
    form.reset();
    setInviteOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team & Roles"
        subtitle="Manage workspace members, departmental reviewers, and simulated role-based UI controls."
        badge={
          <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] tabular-nums">
            {teamMembers.length} members
          </span>
        }
        actions={
          <button
            type="button"
            disabled={!permissions.canManageTeam}
            onClick={() => setInviteOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <UserPlus className="h-4 w-4" />
            Invite Member
          </button>
        }
      />

      {/* Simulated Role Preview Banner */}
      <div className="rounded-card border border-[#BFDBFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#EFF6FF]/40 p-4 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[#0F172A]">
                  Simulated Role-Based UI Permissions
                </p>
                <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#2563EB] border border-[#BFDBFE]">
                  Frontend Demo Control
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                Switch your active preview role below to test how UI actions (approvals, deletions,
                workflow editing, and team administration) adapt. This is a client-side simulation
                only and does not perform server-side authorization.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-control border border-[#CBD5E1] bg-white p-1 shrink-0">
            {ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => updatePreferences({ activeSimulatedRole: role })}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  preferences.activeSimulatedRole === role
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
                )}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters & Members Directory */}
      <div className="overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search members by name, email, or department..."
              className="w-full sm:w-72"
            />
            <FilterDropdown
              label="Role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { label: "All Roles", value: "all", count: teamMembers.length },
                ...ROLES.map((r) => ({
                  label: r,
                  value: r,
                  count: teamMembers.filter((m) => m.role === r).length,
                })),
              ]}
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
            <Users className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>
              {teamMembers.filter((m) => m.status === "Active").length} active ·{" "}
              {teamMembers.filter((m) => m.status === "Invited").length} pending invites
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Member
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Department
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Role
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Status
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Last Active
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="transition-colors hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={member.name}
                        initials={member.initials}
                        color={member.avatarColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0F172A]">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-[#334155]">{member.department}</td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Change role for ${member.name}`}
                      disabled={!permissions.canManageTeam}
                      value={member.role}
                      onChange={(e) => updateMemberRole(member.id, e.target.value as RoleType)}
                      className="h-8 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-[#64748B]"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={member.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums">
                    {formatRelativeTime(member.lastActive)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!permissions.canManageTeam}
                        onClick={() => toggleMemberStatus(member.id)}
                        title={member.status === "Active" ? "Deactivate user" : "Activate user"}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-slate-50 hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <UserCheck className="inline h-3.5 w-3.5 mr-1" />
                        {member.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={!permissions.canManageTeam || member.id === "usr-01"}
                        onClick={() => setRemoveTarget(member)}
                        title="Remove member"
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#EF4444] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className="overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Role Capabilities Reference</h2>
            <p className="text-xs text-[#64748B]">
              Simulated client-side UI permission boundaries across FlowDocs modules
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#64748B]">
            <Info className="h-3.5 w-3.5 text-[#2563EB]" />
            Active preview: <strong className="text-[#0F172A]">{preferences.activeSimulatedRole}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Role
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Upload Docs
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Approve / Reject
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Delete Docs
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Edit Workflows
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Manage Team
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {ROLES.map((role) => {
                const p = ROLE_PERMISSIONS[role];
                const cells = [
                  p.canUploadDocuments,
                  p.canApproveDocuments,
                  p.canDeleteDocuments,
                  p.canEditWorkflows,
                  p.canManageTeam,
                ];
                return (
                  <tr
                    key={role}
                    className={cn(
                      preferences.activeSimulatedRole === role && "bg-[#EFF6FF]/45"
                    )}
                  >
                    <td className="px-5 py-3.5">
                      <StatusBadge status={role} />
                      <p className="mt-1 text-xs text-[#64748B]">{p.description}</p>
                    </td>
                    {cells.map((allowed, idx) => (
                      <td key={idx} className="px-4 py-3.5 text-center">
                        {allowed ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-[#16A34A]">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[#94A3B8]">
                            <X className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        description="Add a new colleague to FlowDocs and assign their departmental review role."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="invite-member-form"
              className="rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
            >
              Send Invitation
            </button>
          </>
        }
      >
        <form
          id="invite-member-form"
          onSubmit={form.handleSubmit(onInviteSubmit)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Jordan Patel"
              {...form.register("name")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-[#EF4444]">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Corporate Email *
            </label>
            <input
              type="email"
              placeholder="jordan.patel@flowdocs.io"
              {...form.register("email")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-[#EF4444]">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                Department
              </label>
              <select
                {...form.register("department")}
                className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                Assigned Role
              </label>
              <select
                {...form.register("role")}
                className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Remove Member Confirmation */}
      <ConfirmDialog
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) removeMember(removeTarget.id);
        }}
        title={`Remove ${removeTarget?.name ?? "member"}?`}
        description="This revokes workspace access for this team member in the frontend directory. Historical audit records remain preserved."
        confirmLabel="Remove Member"
        variant="danger"
      />
    </div>
  );
}
