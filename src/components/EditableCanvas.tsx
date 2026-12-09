"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckSquare,
  Code2,
  Copy,
  CreditCard,
  Donut,
  Download,
  Hand,
  LayoutGrid,
  Maximize2,
  Minus,
  MousePointer2,
  Network,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type {
  BudgetItem,
  ChecklistItem,
  ChecklistStatus,
  EventWorkspaceState,
  ScheduleItem,
  WorkspaceNotification,
} from "@/lib/schema";
import type { StageState } from "./AgentWorkflowStrip";
import { EvidenceBadge } from "./EvidenceBadge";
import { RealityCheckTab } from "./RealityAndActivityTabs";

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
  const [viewMode, setViewMode] = useState<"canvas" | "audit">("canvas");
  const [showNotifs, setShowNotifs] = useState(false);
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [tool, setTool] = useState<"select" | "pan">("select");

  const { brief, realityCheck, pendingDisruption, devilsAdvocate } = state;

  const totalAllocated = realityCheck?.totalAllocated ?? 0;
  const remaining = brief.budgetAmount - totalAllocated;
  const allocatedPct =
    brief.budgetAmount > 0
      ? ((totalAllocated / brief.budgetAmount) * 100).toFixed(1)
      : "0.0";

  const criticalCount =
    realityCheck?.findings.filter((f) => f.severity === "critical").length ?? 0;

  const completedChecklist = state.checklist.filter(
    (c) => c.status === "COMPLETED" || c.status === "VERIFIED"
  ).length;
  const checklistPct =
    state.checklist.length > 0
      ? Math.round((completedChecklist / state.checklist.length) * 100)
      : 0;

  const exportMarkdown = () => {
    const lines = [
      `# ${brief.eventTitle} (${brief.eventType})`,
      `- **Date:** ${brief.date} (${brief.startTime}–${brief.endTime})`,
      `- **Guests:** ${brief.expectedGuests}`,
      `- **Budget:** ${formatMoney(brief.budgetAmount, brief.currency)}`,
      "",
      "## Schedule",
      ...state.schedule.map(
        (s) =>
          `- **${s.startTime}–${s.endTime}** ${s.title} (${s.resource} · ${s.owner})`
      ),
      "",
      "## Budget Split",
      ...state.budget.map(
        (b) =>
          `- **${b.category} — ${b.item}**: ${formatMoney(b.amount, brief.currency)} [${b.evidence}]`
      ),
      "",
      "## Operational Readiness Checklist",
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

  const updateScheduleRow = (id: string, patch: Partial<ScheduleItem>) => {
    onScheduleChange(
      state.schedule.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addScheduleRow = () => {
    onScheduleChange([
      ...state.schedule,
      {
        id: `sch-${Math.random().toString(36).slice(2, 7)}`,
        title: "New Activity Block",
        startTime: "16:30",
        endTime: "17:15",
        resource: "Main Stage",
        owner: "Ops Lead",
        description: "Editable schedule block",
        dependencies: [],
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  const updateBudgetRow = (id: string, patch: Partial<BudgetItem>) => {
    onBudgetChange(
      state.budget.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addBudgetRow = () => {
    onBudgetChange([
      ...state.budget,
      {
        id: `bud-${Math.random().toString(36).slice(2, 7)}`,
        category: "Operations",
        item: "New Expense Line",
        quantity: 1,
        unitCost: 1000,
        amount: 1000,
        basis: "Organizer manual entry",
        priority: "Important",
        notes: "",
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  const updateChecklistRow = (id: string, patch: Partial<ChecklistItem>) => {
    onChecklistChange(
      state.checklist.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addChecklistRow = () => {
    onChecklistChange([
      ...state.checklist,
      {
        id: `chk-${Math.random().toString(36).slice(2, 7)}`,
        parentGroup: "General Readiness",
        task: "New operational readiness task",
        priority: "High",
        owner: "Ops Lead",
        dueWindow: "Before doors open",
        dependencies: [],
        verificationMethod: "Lead role sign-off",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  const mastermindStage = stages[0];
  const workhorseStage = stages[1];
  const auditStage = stages[2];
  const reviseStage = stages[3];

  const statusBadgeText = isRunning
    ? "Agents Running…"
    : criticalCount > 0
      ? `${criticalCount} Conflict(s)`
      : state.revisionNotes.length > 0
        ? "Verified · Revised"
        : "Synced · Ready";

  return (
    <div className="stitch-dot-grid relative flex min-w-0 flex-1 flex-col overflow-hidden">
      {/* STITCH TOP COMMAND BAR */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#2D2F34] bg-[#131314]/85 px-5 py-2.5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={onExpandSidebar}
              aria-label="Expand sidebar"
              className="rounded-lg border border-[#2D2F34] bg-[#1E1F22] p-1.5 text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <h1 className="truncate text-[15px] font-semibold text-[#E3E3E3]">
            {brief.eventTitle || "Untitled Event"}
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
              criticalCount > 0
                ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                : "border-[#A8C7FA]/30 bg-[#A8C7FA]/15 text-[#A8C7FA]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                criticalCount > 0 ? "bg-rose-400" : "bg-[#A8C7FA]"
              }`}
              aria-hidden="true"
            />
            {statusBadgeText}
          </span>
        </div>

        <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
          <div className="hidden items-center gap-3 border-r border-[#2D2F34] pr-3 text-[#A0A6AD] xl:flex">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
              <Calendar className="h-3.5 w-3.5" />
              {brief.date}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
              <Users className="h-3.5 w-3.5" />
              {brief.expectedGuests} expected
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Workspace view"
            className="inline-flex items-center rounded-full border border-[#2D2F34] bg-[#1E1F22] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "canvas"}
              onClick={() => setViewMode("canvas")}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                viewMode === "canvas"
                  ? "bg-[#282A2E] text-[#E3E3E3]"
                  : "text-[#A0A6AD] hover:text-[#E3E3E3]"
              }`}
            >
              Canvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "audit"}
              onClick={() => setViewMode("audit")}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                viewMode === "audit"
                  ? "bg-[#282A2E] text-[#E3E3E3]"
                  : "text-[#A0A6AD] hover:text-[#E3E3E3]"
              }`}
            >
              Reality Check ({(realityCheck?.findings.length ?? 0) + (devilsAdvocate?.findings.length ?? 0)})
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenPrompts}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[12px] font-medium text-[#E3E3E3] transition-colors hover:bg-[#282A2E]"
          >
            <Code2 className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>Prompts</span>
          </button>

          <button
            type="button"
            onClick={exportMarkdown}
            disabled={state.schedule.length === 0 && state.budget.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[12px] font-medium text-[#E3E3E3] transition-colors hover:bg-[#282A2E] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotifs(!showNotifs)}
            aria-label={`Notifications (${notifications.length} active)`}
            aria-expanded={showNotifs}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2D2F34] bg-[#1E1F22] text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FDD663] px-1 font-mono text-[10px] font-semibold text-[#332200]">
                {notifications.length}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute top-11 right-0 z-30 w-80 rounded-xl border border-[#2D2F34] bg-[#1E1F22] p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#E3E3E3]">
                  Operational Alerts
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifs(false)}
                  aria-label="Close alerts"
                  className="text-[#A0A6AD] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#A0A6AD]">No active critical alerts.</p>
              ) : (
                <ul className="space-y-2">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-lg border border-[#2D2F34] bg-[#131314] p-2 text-xs"
                    >
                      <span
                        className={`font-semibold ${
                          n.severity === "critical"
                            ? "text-rose-300"
                            : "text-[#FDD663]"
                        }`}
                      >
                        {n.title}
                      </span>
                      <p className="mt-0.5 text-[11px] text-[#A0A6AD]">{n.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </header>

      {/* MAIN SCROLLABLE CANVAS BOARD */}
      <div
        className={`stitch-scroll flex-1 overflow-y-auto p-5 pb-24 ${
          tool === "pan" ? "cursor-grab" : ""
        }`}
      >
        <div
          id="canvas-board"
          className="mx-auto flex w-full max-w-[1520px] origin-top-left flex-col gap-4 transition-transform duration-150"
          style={zoom === 100 ? undefined : { transform: `scale(${zoom / 100})` }}
        >
          {/* ERROR BANNER */}
          {errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-[11px] font-medium text-white hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {/* PENDING DISRUPTION PROPOSAL BANNER */}
          {pendingDisruption && (
            <section
              aria-label="Live disruption proposal"
              className="stitch-node-shadow rounded-xl border border-[#FDD663]/50 bg-[#1E1F22] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#FDD663]">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      Live Change Proposal · {pendingDisruption.extractedFact}
                    </span>
                  </div>
                  <ul className="list-disc space-y-0.5 pl-5 text-xs text-[#E3E3E3]">
                    {pendingDisruption.impactSummary.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-[#FDD663]/90">
                    <strong>Devil&apos;s Advocate: </strong>
                    {pendingDisruption.devilsAdvocateNote}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onRejectDisruption}
                    className="rounded-full border border-[#2D2F34] bg-[#131314] px-3 py-1.5 text-xs font-medium text-[#E3E3E3] hover:bg-[#282A2E]"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={onApplyDisruption}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FDD663] px-3.5 py-1.5 text-xs font-semibold text-[#332200] hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Apply changes
                  </button>
                </div>
              </div>

              {pendingDisruption.visitorAnnouncementDraft && (
                <div className="mt-3 rounded-lg border border-[#2D2F34] bg-[#131314] p-2.5 text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A0A6AD]">
                      <Share2 className="h-3 w-3" />
                      Draft visitor announcement
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyAnnouncement(
                          pendingDisruption.visitorAnnouncementDraft || ""
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#A8C7FA] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedBroadcast ? "Copied" : "Copy text"}
                    </button>
                  </div>
                  <p className="text-[#E3E3E3]">
                    {pendingDisruption.visitorAnnouncementDraft}
                  </p>
                </div>
              )}
            </section>
          )}

          {viewMode === "audit" ? (
            <div className="stitch-node-shadow rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 p-5">
              <RealityCheckTab
                state={state}
                onReAudit={onReAudit}
                isRunning={isRunning}
              />
            </div>
          ) : (
            <>
              {/* AGENT COLLABORATION NODE */}
              <section
                aria-label="Agent Collaboration"
                className="stitch-node-shadow overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-[#A8C7FA]" />
                    <span className="text-[13px] font-semibold text-[#E3E3E3]">
                      Agent Collaboration (TRIDEV)
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#6DD58C]">
                    {isRunning
                      ? "EXECUTING LIVE PIPELINE…"
                      : `3/3 SYNCED · ${reviseStage?.detail || "READY"}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-3">
                  {/* Mastermind */}
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#232529] bg-[#131314]/80 px-3 py-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full bg-[#A8C7FA] ${
                        mastermindStage?.status === "running" ? "animate-ping" : ""
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#E3E3E3]">
                          Mastermind (Brahma)
                        </span>
                        <span className="text-[11px] font-semibold text-[#A8C7FA]">
                          {mastermindStage?.status === "running"
                            ? "Running"
                            : "Planning"}
                        </span>
                      </div>
                      <p className="truncate text-[12px] text-[#A0A6AD]">
                        {mastermindStage?.detail}
                      </p>
                    </div>
                  </div>

                  {/* Workhorse */}
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#232529] bg-[#131314]/80 px-3 py-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full bg-[#6DD58C] ${
                        workhorseStage?.status === "running" ||
                        reviseStage?.status === "running"
                          ? "animate-ping"
                          : ""
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#E3E3E3]">
                          Workhorse (Vishnu)
                        </span>
                        <span className="text-[11px] font-semibold text-[#6DD58C]">
                          {reviseStage?.status === "running"
                            ? "Revising"
                            : "Execution"}
                        </span>
                      </div>
                      <p className="truncate text-[12px] text-[#A0A6AD]">
                        {reviseStage?.status === "running"
                          ? reviseStage.detail
                          : workhorseStage?.detail}
                      </p>
                    </div>
                  </div>

                  {/* Devil's Advocate */}
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#232529] bg-[#131314]/80 px-3 py-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full bg-[#FDD663] ${
                        auditStage?.status === "running" ? "animate-ping" : ""
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#E3E3E3]">
                          Devil&apos;s Advocate (Shiva)
                        </span>
                        <span className="text-[11px] font-semibold text-[#FDD663]">
                          {auditStage?.status === "running"
                            ? "Auditing"
                            : "Audit"}
                        </span>
                      </div>
                      <p className="truncate text-[12px] text-[#A0A6AD]">
                        {auditStage?.detail}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ROW 1: EVENT OVERVIEW + PLANNING STATUS & REALITY CHECK */}
              <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
                {/* Event Overview Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <LayoutGrid className="h-4 w-4 text-[#A0A6AD]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Event Overview
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[#9097A0]">
                      {state.providerMeta
                        ? `${state.providerMeta.provider} · ${state.providerMeta.model}`
                        : "Ready"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div className="space-y-1.5">
                      <span className="text-[12px] font-medium text-[#A8C7FA]">
                        {brief.cityOrLocation || "Location not specified"} •{" "}
                        {brief.eventType} ({brief.venueMode})
                      </span>
                      <p className="max-w-prose text-[13px] text-[#A0A6AD]">
                        {state.mastermind?.eventObjectives?.[0] ||
                          "Enter your brief and nested constraints on the left, then click Plan Event to launch Mastermind, Workhorse, and Devil's Advocate."}
                      </p>
                      {realityCheck && realityCheck.nestedGroupSums.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {realityCheck.nestedGroupSums.map((g) => (
                            <span
                              key={g.groupId}
                              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                                g.exceedsTotalBudget
                                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                                  : "border-[#2D2F34] bg-[#131314] text-[#6DD58C]"
                              }`}
                            >
                              {g.label}: {formatMoney(g.sum, brief.currency)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-t border-[#232529] pt-3 sm:grid-cols-4">
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Budget Cap
                        </span>
                        <p className="font-mono text-[15px] font-semibold text-[#E3E3E3] tabular-nums">
                          {formatMoney(brief.budgetAmount, brief.currency)}
                        </p>
                        <span className="text-[11px] text-[#6DD58C]">
                          {formatMoney(realityCheck?.perGuestCost ?? 0, brief.currency)}/guest
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Schedule
                        </span>
                        <p className="font-mono text-[15px] font-semibold text-[#E3E3E3] tabular-nums">
                          {state.schedule.length} blocks
                        </p>
                        <span className="text-[11px] text-[#A0A6AD]">
                          {realityCheck?.scheduleOverlaps.length ?? 0} overlaps
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Readiness
                        </span>
                        <p className="font-mono text-[15px] font-semibold text-[#A8C7FA] tabular-nums">
                          {devilsAdvocate ? `${devilsAdvocate.readinessScore}%` : "—"}
                        </p>
                        <span className="text-[11px] text-[#A0A6AD]">
                          {devilsAdvocate?.verdict.replace(/_/g, " ") || "Pending"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Days Out
                        </span>
                        <p className="font-mono text-[15px] font-semibold text-[#E3E3E3] tabular-nums">
                          {realityCheck?.daysUntilEvent ?? "—"}
                        </p>
                        <span className="text-[11px] text-[#A0A6AD]">
                          {criticalCount} critical
                        </span>
                      </div>
                    </div>
                  </div>
                </article>

                {/* Planning Status & Reality Check Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-5">
                  <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <Donut className="h-4 w-4 text-[#6DD58C]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Reality Check &amp; Readiness
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={onReAudit}
                      disabled={isRunning || state.schedule.length === 0}
                      className="font-mono text-[11px] text-[#FDD663] hover:underline disabled:opacity-40"
                    >
                      Re-audit edits
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#E3E3E3]">Budget Compliance</span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            remaining < 0 ? "text-rose-400" : "text-[#6DD58C]"
                          }`}
                        >
                          {remaining < 0 ? "OVER BUDGET" : `${allocatedPct}% used`}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#282A2E]">
                        <div
                          className={`h-full rounded-full ${
                            remaining < 0 ? "bg-rose-500" : "bg-[#6DD58C]"
                          }`}
                          style={{
                            width: `${Math.min(100, Number(allocatedPct) || 0)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#E3E3E3]">Contingency Buffer</span>
                        <span className="font-mono text-[11px] text-[#A8C7FA] tabular-nums">
                          {realityCheck?.contingencyPercent ?? 0}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#282A2E]">
                        <div
                          className="h-full rounded-full bg-[#A8C7FA]"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((realityCheck?.contingencyPercent ?? 0) * 5)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#E3E3E3]">Checklist Verification</span>
                        <span className="font-mono text-[11px] text-[#FDD663] tabular-nums">
                          {checklistPct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#282A2E]">
                        <div
                          className="h-full rounded-full bg-[#FDD663]"
                          style={{ width: `${checklistPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#232529] pt-2 text-[11.5px]">
                      <span className="text-[#A0A6AD]">
                        Deterministic conflicts:{" "}
                        <strong
                          className={
                            criticalCount > 0 ? "text-rose-400" : "text-[#6DD58C]"
                          }
                        >
                          {criticalCount}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewMode("audit")}
                        className="text-[#A8C7FA] hover:underline"
                      >
                        View all findings →
                      </button>
                    </div>
                  </div>
                </article>
              </div>

              {/* ROW 2: SCHEDULE PREVIEW NODE + BUDGET SUMMARY NODE */}
              <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
                {/* Schedule Preview Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-[#A8C7FA]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Schedule Preview (Editable)
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={addScheduleRow}
                      className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#A8C7FA] hover:bg-[#282A2E]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Row</span>
                    </button>
                  </div>

                  {realityCheck && realityCheck.scheduleOverlaps.length > 0 && (
                    <div
                      role="alert"
                      className="border-b border-rose-500/30 bg-rose-500/15 px-4 py-2 text-xs text-rose-200"
                    >
                      {realityCheck.scheduleOverlaps.map((o) => o.summary).join(" ")}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead className="border-b border-[#232529] bg-[#131314]/50">
                        <tr>
                          <th className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                            Time
                          </th>
                          <th className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                            Session / Block
                          </th>
                          <th className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                            Zone / Owner
                          </th>
                          <th className="px-3 py-2 text-right text-[11px] font-medium text-[#A0A6AD]">
                            Check
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#232529]">
                        {state.schedule.map((item) => (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-[#282A2E]/40"
                          >
                            <td className="px-3 py-2 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <input
                                  type="time"
                                  value={item.startTime}
                                  aria-label={`Start time for ${item.title}`}
                                  onChange={(e) =>
                                    updateScheduleRow(item.id, {
                                      startTime: e.target.value,
                                    })
                                  }
                                  className="rounded border border-[#2D2F34] bg-[#131314] px-1.5 py-0.5 font-mono text-[11px] text-[#E3E3E3]"
                                />
                                <span className="text-[#9097A0]">–</span>
                                <input
                                  type="time"
                                  value={item.endTime}
                                  aria-label={`End time for ${item.title}`}
                                  onChange={(e) =>
                                    updateScheduleRow(item.id, {
                                      endTime: e.target.value,
                                    })
                                  }
                                  className="rounded border border-[#2D2F34] bg-[#131314] px-1.5 py-0.5 font-mono text-[11px] text-[#E3E3E3]"
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={item.title}
                                aria-label="Session title"
                                onChange={(e) =>
                                  updateScheduleRow(item.id, { title: e.target.value })
                                }
                                className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-[12.5px] font-medium text-[#E3E3E3] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={item.resource}
                                aria-label="Zone or resource"
                                onChange={(e) =>
                                  updateScheduleRow(item.id, {
                                    resource: e.target.value,
                                  })
                                }
                                className="w-32 rounded border border-transparent bg-transparent px-1 py-0.5 text-[11.5px] text-[#A0A6AD] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:text-[#E3E3E3] focus:outline-none"
                              />
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <EvidenceBadge status={item.evidence} compact />
                                <button
                                  type="button"
                                  onClick={() =>
                                    onScheduleChange(
                                      state.schedule.filter((s) => s.id !== item.id)
                                    )
                                  }
                                  aria-label={`Remove ${item.title}`}
                                  className="rounded p-1 text-[#9097A0] hover:bg-rose-500/15 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>

                {/* Budget Summary Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-5">
                  <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-[#A8C7FA]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Budget Summary (Editable)
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={addBudgetRow}
                      className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#A8C7FA] hover:bg-[#282A2E]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Expense</span>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#232529] bg-[#131314]/80 p-3">
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Committed
                        </span>
                        <p className="font-mono text-[15px] font-semibold text-[#E3E3E3] tabular-nums">
                          {formatMoney(totalAllocated, brief.currency)}
                        </p>
                        <span
                          className={`text-[11.5px] ${
                            remaining < 0 ? "text-rose-400" : "text-[#6DD58C]"
                          }`}
                        >
                          {allocatedPct}% allocated
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
                          Remaining
                        </span>
                        <p
                          className={`font-mono text-[15px] font-semibold tabular-nums ${
                            remaining < 0 ? "text-rose-400" : "text-[#E3E3E3]"
                          }`}
                        >
                          {formatMoney(remaining, brief.currency)}
                        </p>
                        <span className="text-[11.5px] text-[#A0A6AD]">
                          Reserve {formatMoney(realityCheck?.contingencyAmount ?? 0, brief.currency)}
                        </span>
                      </div>
                    </div>

                    <div className="divide-y divide-[#232529]">
                      {state.budget.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <input
                              type="text"
                              value={item.item}
                              aria-label="Expense line item"
                              onChange={(e) =>
                                updateBudgetRow(item.id, { item: e.target.value })
                              }
                              className="w-full rounded border border-transparent bg-transparent px-1 text-[12px] text-[#E3E3E3] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none"
                            />
                            <span className="px-1 text-[10.5px] text-[#9097A0]">
                              {item.category} · {item.priority}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={item.amount}
                              aria-label={`Amount for ${item.item}`}
                              onChange={(e) =>
                                updateBudgetRow(item.id, {
                                  amount: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-24 rounded border border-[#2D2F34] bg-[#131314] px-2 py-1 text-right font-mono text-[11.5px] text-[#E3E3E3] tabular-nums focus:border-[#A8C7FA] focus:outline-none"
                            />
                            <EvidenceBadge status={item.evidence} compact />
                            <button
                              type="button"
                              onClick={() =>
                                onBudgetChange(
                                  state.budget.filter((b) => b.id !== item.id)
                                )
                              }
                              aria-label={`Delete ${item.item}`}
                              className="rounded p-1 text-[#9097A0] hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              </div>

              {/* ROW 3: OPERATIONAL CHECKLIST NODE + AGENT ACTIVITY & AUDIT NODE */}
              <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
                {/* Operational Checklist Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="h-4 w-4 text-[#6DD58C]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Operational Readiness Checklist
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#A0A6AD] tabular-nums">
                        {completedChecklist} OF {state.checklist.length} READY
                      </span>
                      <button
                        type="button"
                        onClick={addChecklistRow}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#6DD58C] hover:bg-[#282A2E]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Task</span>
                      </button>
                    </div>
                  </div>

                  <ul className="divide-y divide-[#232529] p-4">
                    {state.checklist.map((item) => {
                      const done =
                        item.status === "COMPLETED" || item.status === "VERIFIED";
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={done}
                              aria-label={`Mark ${item.task} completed`}
                              onChange={(e) =>
                                updateChecklistRow(item.id, {
                                  status: e.target.checked
                                    ? "COMPLETED"
                                    : "NEEDS_CONFIRMATION",
                                  needsConfirmation: !e.target.checked,
                                })
                              }
                              className="mt-1 h-4 w-4 cursor-pointer rounded border-[#2D2F34] bg-[#131314] accent-[#6DD58C]"
                            />
                            <div className="min-w-0 flex-1">
                              <input
                                type="text"
                                value={item.task}
                                aria-label="Checklist task"
                                onChange={(e) =>
                                  updateChecklistRow(item.id, {
                                    task: e.target.value,
                                  })
                                }
                                className={`w-full rounded border border-transparent bg-transparent px-1 text-[12.5px] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none ${
                                  done
                                    ? "text-[#A0A6AD] line-through"
                                    : "text-[#E3E3E3]"
                                }`}
                              />
                              <p className="px-1 text-[11px] text-[#9097A0]">
                                {item.owner} · Verify: {item.verificationMethod}
                              </p>
                            </div>
                          </div>

                          <select
                            value={item.status}
                            aria-label={`Status for ${item.task}`}
                            onChange={(e) =>
                              updateChecklistRow(item.id, {
                                status: e.target.value as ChecklistStatus,
                              })
                            }
                            className="rounded-md border border-[#2D2F34] bg-[#131314] px-2 py-1 font-mono text-[10.5px] text-[#E3E3E3]"
                          >
                            <option value="PLANNED">PLANNED</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="VERIFIED">VERIFIED</option>
                            <option value="NEEDS_CONFIRMATION">CONFIRM</option>
                            <option value="BLOCKED">BLOCKED</option>
                          </select>
                        </li>
                      );
                    })}
                  </ul>
                </article>

                {/* Agent Activity & Devil's Advocate Feed Node */}
                <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-6">
                  <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-[#FDD663]" />
                      <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
                        Devil&apos;s Advocate Revisions &amp; Activity
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[#9097A0]">
                      TRACEABLE LOG
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5 p-4">
                    {state.revisionNotes.length > 0 && (
                      <div className="rounded-lg border border-[#6DD58C]/35 bg-[#6DD58C]/10 p-3 text-xs">
                        <span className="font-semibold text-[#6DD58C]">
                          Workhorse Revisions Applied (v1 → v2)
                        </span>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11.5px] text-[#E3E3E3]">
                          {state.revisionNotes.map((note, idx) => (
                            <li key={idx}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {devilsAdvocate?.findings.map((f) => (
                      <div
                        key={f.id}
                        className="flex flex-col gap-1 rounded-lg border border-[#232529] bg-[#131314]/80 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#FDD663]">
                            <span className="h-2 w-2 rounded-full bg-[#FDD663]" />
                            Devil&apos;s Advocate → Workhorse
                          </span>
                          <span className="font-mono text-[10.5px] text-[#9097A0] uppercase">
                            {f.severity}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#E3E3E3]">{f.observation}</p>
                        <p className="text-[11px] text-[#A0A6AD]">
                          Fix: {f.suggestedCorrection}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            </>
          )}
        </div>
      </div>

      {/* STITCH FLOATING BOTTOM CANVAS TOOLBAR (Desktop) */}
      <div className="stitch-node-shadow fixed right-6 bottom-4 z-20 hidden items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22]/90 px-2 py-1 backdrop-blur-md lg:inline-flex">
        <button
          type="button"
          onClick={() => setTool("select")}
          aria-label="Select tool"
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            tool === "select"
              ? "bg-[#282A2E] text-[#E3E3E3]"
              : "text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
          }`}
        >
          <MousePointer2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setTool("pan")}
          aria-label="Pan canvas"
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            tool === "pan"
              ? "bg-[#282A2E] text-[#E3E3E3]"
              : "text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
          }`}
        >
          <Hand className="h-3.5 w-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-[#2D2F34]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(70, z - 10))}
          aria-label="Zoom out"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="px-1.5 font-mono text-[11px] text-[#E3E3E3] tabular-nums">
          {zoom}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(130, z + 10))}
          aria-label="Zoom in"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(100)}
          aria-label="Fit to screen"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
