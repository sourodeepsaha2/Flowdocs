"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  GitBranch,
  LifeBuoy,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "How do I create conditional routing branches in the Visual Workflow Builder?",
    a: "Drag a Condition Check node onto the canvas, click it to open the Node Inspector on the right, define your expression (e.g., claim.amount > 50000), and either connect the green True / gray False handles manually or click '+ True Branch' / '+ False Branch' in the inspector.",
  },
  {
    q: "Can I preview and download real local PDF files uploaded in the Documents view?",
    a: "Yes. Use the 'Upload Document' button in the top bar to attach any local PDF or image file. FlowDocs stores a local preview URL in browser memory/storage so you can inspect it inside the Document Details workspace and download it anytime.",
  },
  {
    q: "Are audit logs editable or deletable?",
    a: "No. Every upload, validation run, approval, rejection, comment, workflow publish, and team role update appends an immutable entry to the Audit Logs timeline.",
  },
  {
    q: "How do simulated role-based permissions work?",
    a: "Navigate to Team & Roles to switch your active preview role between Administrator, Manager, Reviewer, and Employee. This demonstrates client-side UI capability gating across the application.",
  },
];

const supportSchema = z.object({
  subject: z.string().min(4, "Enter a brief subject"),
  category: z.enum(["Workflows", "Validation Engine", "Approvals & SLA", "Account & Billing"]),
  details: z.string().min(12, "Please describe your question (min 12 characters)"),
});

type SupportValues = z.infer<typeof supportSchema>;

export default function HelpPage() {
  const addToast = useFlowDocsStore((s) => s.addToast);
  const [query, setQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ticketOpen, setTicketOpen] = useState(false);

  const form = useForm<SupportValues>({
    resolver: zodResolver(supportSchema),
    defaultValues: {
      subject: "",
      category: "Workflows",
      details: "",
    },
  });

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase())
  );

  const onTicketSubmit = (values: SupportValues) => {
    addToast(
      "Support request submitted",
      `Ticket created under ${values.category}: "${values.subject}"`,
      "success"
    );
    form.reset();
    setTicketOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help & Support"
        subtitle="Platform documentation, operational status, and enterprise support resources."
        actions={
          <button
            type="button"
            onClick={() => setTicketOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-control bg-[#2563EB] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
          >
            <MessageSquare className="h-4 w-4" />
            Contact Support
          </button>
        }
      />

      {/* Quick Start Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            title: "Document Ingestion & OCR",
            desc: "Learn how multi-file upload, schema verification, and PDF inspection pipelines work.",
            href: "/documents",
            icon: FileText,
          },
          {
            title: "Visual Workflow Orchestration",
            desc: "Build drag-and-drop approval flows with conditional gates, AI review, and SLA alerts.",
            href: "/workflows/builder",
            icon: GitBranch,
          },
          {
            title: "Compliance & Audit Trail",
            desc: "Inspect append-only custody logs and export regulatory evidence reports to CSV.",
            href: "/audit-logs",
            icon: ShieldCheck,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card transition-all hover:border-[#BFDBFE] hover:shadow-card-hover"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB]">
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{card.desc}</p>
            </Link>
          );
        })}
      </section>

      {/* FAQ + System Status */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              <h2 className="text-base font-semibold text-[#0F172A]">Frequently Asked Questions</h2>
            </div>
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search help articles..."
              className="w-full sm:w-60"
            />
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#0F172A]">{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-[#64748B] transition-transform",
                        isOpen && "rotate-180 text-[#2563EB]"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-[#0F172A]">Platform Service Status</h2>
            </div>
            <div className="mt-4 space-y-3">
              {[
                "Document Ingestion API",
                "OCR & AI Validation Engine",
                "Workflow Execution Runtime",
                "Immutable Audit Ledger",
              ].map((svc) => (
                <div key={svc} className="flex items-center justify-between text-xs">
                  <span className="text-[#334155]">{svc}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Operational
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-[#BFDBFE] bg-[#EFF6FF]/60 p-5">
            <p className="text-sm font-semibold text-[#0F172A]">Need Enterprise Onboarding?</p>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Our solutions architects help configure custom ACORD, KYC, and SOC-2 validation rules
              for your organization.
            </p>
            <button
              type="button"
              onClick={() => setTicketOpen(true)}
              className="mt-3.5 rounded-control bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Open Support Ticket
            </button>
          </div>
        </div>
      </section>

      {/* Support Modal */}
      <Modal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        title="Contact FlowDocs Support"
        description="Submit a question or technical issue. Our enterprise response SLA is under 2 hours."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTicketOpen(false)}
              className="rounded-control border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="support-ticket-form"
              className="rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
            >
              Submit Request
            </button>
          </>
        }
      >
        <form
          id="support-ticket-form"
          onSubmit={form.handleSubmit(onTicketSubmit)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Subject *</label>
            <input
              type="text"
              placeholder="e.g. Custom webhook payload format for Claim Processing"
              {...form.register("subject")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
            {form.formState.errors.subject && (
              <p className="mt-1 text-xs text-[#EF4444]">{form.formState.errors.subject.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Category</label>
            <select
              {...form.register("category")}
              className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="Workflows">Workflows</option>
              <option value="Validation Engine">Validation Engine</option>
              <option value="Approvals & SLA">Approvals & SLA</option>
              <option value="Account & Billing">Account & Billing</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">Details *</label>
            <textarea
              rows={4}
              placeholder="Describe how we can assist your team..."
              {...form.register("details")}
              className="w-full rounded-control border border-[#E2E8F0] p-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
            {form.formState.errors.details && (
              <p className="mt-1 text-xs text-[#EF4444]">{form.formState.errors.details.message}</p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
