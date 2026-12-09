"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Code2,
  Copy,
  Download,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type {
  BudgetItem,
  ChecklistItem,
  EventWorkspaceState,
  ScheduleItem,
  WorkspaceNotification,
} from "@/lib/schema";
import { AgentWorkflowStrip, type StageState } from "./AgentWorkflowStrip";
import { BudgetTab } from "./BudgetTab";
import { ChecklistTab } from "./ChecklistTab";
import { AgentActivityTab, OverviewTab, RealityCheckTab } from "./RealityAndActivityTabs";
import { ScheduleTab } from "./ScheduleTab";

export type WorkspaceTabId =
  | "overview"
  | "schedule"
  | "budget"
  | "checklist"
  | "reality"
  | "activity";

interface Props {
  state: EventWorkspaceState;
  stages: StageState[];
  errorMessage: string | null;
  notifications: WorkspaceNotification[];
  sidebarCollapsed: boolean;
  isRunning: boolean;
  onExpandSidebar: () => void;
  onOpenPrompts: () => void;
  onRetry: () => void;
  onScheduleChange: (next: ScheduleItem[]) => void;
  onBudgetChange: (next: BudgetItem[]) => void;
  onChecklistChange: (next: ChecklistItem[]) => void;
  onReAudit: () => void;
  onApplyDisruption: () => void;
  onRejectDisruption: () => void;
}

const TABS: Array<{ id: WorkspaceTabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "schedule", label: "Schedule" },
  { id: "budget", label: "Budget" },
  { id: "checklist", label: "Checklist" },
  { id: "reality", label: "Reality Check" },
  { id: "activity", label: "Agent Activity" },
];

export function EditableCanvas({
  state,
  stages,
  errorMessage,
  notifications,
  sidebarCollapsed,
  isRunning,
  onExpandSidebar,
  onOpenPrompts,
  onRetry,
  onScheduleChange,
  onBudgetChange,
  onChecklistChange,
  onReAudit,
  onApplyDisruption,
  onRejectDisruption,
}: Props) {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("overview");
  const [showNotifs, setShowNotifs] = useState(false);
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  const { brief, realityCheck, pendingDisruption } = state;

  const exportMarkdown = () => {
    const lines = [
      `# ${brief.eventTitle} (${brief.eventType})`,
      `- **Date:** ${brief.date} (${brief.startTime}–${brief.endTime})`,
      `- **Guests:** ${brief.expectedGuests}`,
      `- **Budget:** ${formatMoney(brief.budgetAmount, brief.currency)}`,
      "",
      "## Schedule",
      ...state.schedule.map(
        (s) => `- **${s.startTime}–${s.endTime}** ${s.title} (${s.resource} · ${s.owner})`
      ),
      "",
      "## Budget Split",
      ...state.budget.map(
        (b) =>
          `- **${b.category} — ${b.item}**: ${formatMoney(b.amount, brief.currency)} [${b.evidence}]`
      ),
      "",
      "## Readiness Checklist",
      ...state.checklist.map(
        (c) =>
          `- [${c.status}] (${c.priority}) ${c.task} — Owner: ${c.owner} · Verify: ${c.verificationMethod}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${brief.eventTitle.toLowerCase().replace(/\s+/g, "-")}-tridev.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyAnnouncement = async (text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedBroadcast(true);
    setTimeout(() => setCopiedBroadcast(false), 1800);
  };

  const criticalCount = notifications.filter((n) => n.severity === "critical").length;

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Main Workspace Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#10131a]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onExpandSidebar}
              aria-label="Expand sidebar"
              className="rounded-lg border border-white/12 bg-white/5 p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-white">
                {brief.eventTitle || "Untitled Event"}
              </h1>
              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300">
                {brief.eventType}
              </span>
            </div>
            <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
              {brief.date} · {brief.expectedGuests} guests ·{" "}
              {formatMoney(brief.budgetAmount, brief.currency)}
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotifs(!showNotifs)}
            aria-expanded={showNotifs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
          >
            <Bell className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Alerts</span>
            {notifications.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-semibold ${
                  criticalCount > 0
                    ? "bg-rose-500/25 text-rose-200"
                    : "bg-amber-500/25 text-amber-200"
                }`}
              >
                {notifications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPrompts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
          >
            <Code2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            Inspect prompts
          </button>

          <button
            type="button"
            onClick={exportMarkdown}
            disabled={state.schedule.length === 0 && state.budget.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-500/12 px-2.5 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
            Export MD
          </button>

          {showNotifs && (
            <div className="absolute top-11 right-0 z-30 w-80 rounded-xl border border-white/15 bg-[#12161f] p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  Action &amp; Risk Alerts
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifs(false)}
                  aria-label="Close alerts"
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  No active critical alerts right now.
                </p>
              ) : (
                <ul className="space-y-2">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-lg border border-white/10 bg-black/35 p-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (n.tabTarget) setActiveTab(n.tabTarget);
                          setShowNotifs(false);
                        }}
                        className="w-full text-left"
                      >
                        <span
                          className={`font-semibold ${
                            n.severity === "critical"
                              ? "text-rose-300"
                              : "text-amber-300"
                          }`}
                        >
                          {n.title}
                        </span>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {n.detail}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Canvas Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 lg:p-5">
        {/* War Room Live Pipeline */}
        <AgentWorkflowStrip
          stages={stages}
          errorMessage={errorMessage}
          onRetry={onRetry}
        />

        {/* Pending Live Change / Disruption Proposal Banner */}
        {pendingDisruption && (
          <section
            aria-label="Proposed disruption patch"
            className="rounded-xl border border-amber-400/45 bg-amber-500/[0.08] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400" strokeWidth={1.6} />
                  <span>
                    Live Change Proposal · {pendingDisruption.extractedFact}
                  </span>
                </div>
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-zinc-200">
                  {pendingDisruption.impactSummary.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-amber-200/90">
                  <strong>Devil&apos;s Advocate check: </strong>
                  {pendingDisruption.devilsAdvocateNote}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={onRejectDisruption}
                  className="rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={onApplyDisruption}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Apply changes
                </button>
              </div>
            </div>

            {pendingDisruption.visitorAnnouncementDraft && (
              <div className="mt-3 rounded-lg border border-white/10 bg-black/40 p-2.5 text-xs">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Draft visitor announcement
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyAnnouncement(
                        pendingDisruption.visitorAnnouncementDraft || ""
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-teal-300 hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedBroadcast ? "Copied" : "Copy text"}
                  </button>
                </div>
                <p className="text-zinc-200">
                  {pendingDisruption.visitorAnnouncementDraft}
                </p>
              </div>
            )}
          </section>
        )}

        {/* KPI Summary Strip */}
        <section
          aria-label="Deterministic metrics"
          className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-white/10 bg-[#13161d] px-3.5 py-2.5">
            <span className="text-[11px] text-zinc-400">Allocated vs Budget</span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
              {formatMoney(realityCheck?.totalAllocated ?? 0, brief.currency)} /{" "}
              {formatMoney(brief.budgetAmount, brief.currency)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#13161d] px-3.5 py-2.5">
            <span className="text-[11px] text-zinc-400">Cost per Guest</span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
              {formatMoney(realityCheck?.perGuestCost ?? 0, brief.currency)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#13161d] px-3.5 py-2.5">
            <span className="text-[11px] text-zinc-400">Readiness Score</span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-teal-300 tabular-nums">
              {state.devilsAdvocate
                ? `${state.devilsAdvocate.readinessScore}/100`
                : "Pending"}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#13161d] px-3.5 py-2.5">
            <span className="text-[11px] text-zinc-400">Active Conflicts</span>
            <p
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                (realityCheck?.findings.filter((f) => f.severity === "critical")
                  .length ?? 0) > 0
                  ? "text-rose-400"
                  : "text-emerald-300"
              }`}
            >
              {realityCheck?.findings.filter((f) => f.severity === "critical")
                .length ?? 0}{" "}
              critical
            </p>
          </div>
        </section>

        {/* Workspace Tablist */}
        <div className="rounded-2xl border border-white/10 bg-[#13161d]/95 p-4">
          <div
            role="tablist"
            aria-label="Event workspace views"
            className="mb-4 flex gap-1 overflow-x-auto border-b border-white/10"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    selected
                      ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-teal-400"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
            {activeTab === "overview" && (
              <OverviewTab state={state} onDeploy={onRetry} isRunning={isRunning} />
            )}
            {activeTab === "schedule" && (
              <ScheduleTab
                items={state.schedule}
                realityCheck={realityCheck}
                onChange={onScheduleChange}
              />
            )}
            {activeTab === "budget" && (
              <BudgetTab
                brief={brief}
                items={state.budget}
                realityCheck={realityCheck}
                onChange={onBudgetChange}
              />
            )}
            {activeTab === "checklist" && (
              <ChecklistTab
                items={state.checklist}
                onChange={onChecklistChange}
              />
            )}
            {activeTab === "reality" && (
              <RealityCheckTab
                state={state}
                onReAudit={onReAudit}
                isRunning={isRunning}
              />
            )}
            {activeTab === "activity" && <AgentActivityTab state={state} />}
          </div>
        </div>
      </div>
    </div>
  );
}
