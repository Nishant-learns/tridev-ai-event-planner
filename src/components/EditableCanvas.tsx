"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { StageState } from "@/hooks/useTridevWorkspace";
import { exportWorkspaceMarkdown } from "@/lib/export-markdown";
import type {
  BudgetItem,
  ChecklistItem,
  EventWorkspaceState,
  ScheduleItem,
  WorkspaceNotification,
} from "@/lib/schema";
import { AgentCollaborationNode } from "./canvas/AgentCollaborationNode";
import { BudgetNode } from "./canvas/BudgetNode";
import { CanvasHeader } from "./canvas/CanvasHeader";
import { CanvasToolbar } from "./canvas/CanvasToolbar";
import { ChecklistAndAuditRow } from "./canvas/ChecklistAndAuditRow";
import { DisruptionBanner } from "./canvas/DisruptionBanner";
import { OverviewAndRealityRow } from "./canvas/OverviewAndRealityRow";
import { RealityCheckPanel } from "./canvas/RealityCheckPanel";
import { ScheduleNode } from "./canvas/ScheduleNode";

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

/**
 * Main 80% interactive Stitch Canvas composing header, agent collaboration,
 * Reality Check overview, editable schedule/budget/checklist nodes, and zoom dock.
 */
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
  const totalFindingsCount =
    (realityCheck?.findings.length ?? 0) + (devilsAdvocate?.findings.length ?? 0);

  const completedChecklist = state.checklist.filter(
    (c) => c.status === "COMPLETED" || c.status === "VERIFIED"
  ).length;
  const checklistPct =
    state.checklist.length > 0
      ? Math.round((completedChecklist / state.checklist.length) * 100)
      : 0;

  const statusBadgeText = isRunning
    ? "Agents Running…"
    : criticalCount > 0
      ? `${criticalCount} Conflict(s)`
      : state.revisionNotes.length > 0
        ? "Verified · Revised"
        : "Synced · Ready";

  return (
    <div className="stitch-dot-grid relative flex min-w-0 flex-1 flex-col overflow-hidden">
      <CanvasHeader
        brief={brief}
        statusBadgeText={statusBadgeText}
        criticalCount={criticalCount}
        findingsCount={totalFindingsCount}
        viewMode={viewMode}
        notifications={notifications}
        sidebarCollapsed={sidebarCollapsed}
        canExport={state.schedule.length > 0 || state.budget.length > 0}
        onExpandSidebar={onExpandSidebar}
        onChangeView={setViewMode}
        onOpenPrompts={onOpenPrompts}
        onExport={() => exportWorkspaceMarkdown(state)}
      />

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
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {pendingDisruption && (
            <DisruptionBanner
              proposal={pendingDisruption}
              onApply={onApplyDisruption}
              onReject={onRejectDisruption}
            />
          )}

          {viewMode === "audit" ? (
            <div className="stitch-node-shadow rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 p-5">
              <RealityCheckPanel
                state={state}
                onReAudit={onReAudit}
                isRunning={isRunning}
              />
            </div>
          ) : (
            <>
              <AgentCollaborationNode stages={stages} isRunning={isRunning} />

              <OverviewAndRealityRow
                state={state}
                remaining={remaining}
                allocatedPct={allocatedPct}
                checklistPct={checklistPct}
                criticalCount={criticalCount}
                isRunning={isRunning}
                onReAudit={onReAudit}
                onViewFindings={() => setViewMode("audit")}
              />

              <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
                <ScheduleNode
                  schedule={state.schedule}
                  realityCheck={realityCheck}
                  onChange={onScheduleChange}
                />
                <BudgetNode
                  brief={brief}
                  budget={state.budget}
                  realityCheck={realityCheck}
                  totalAllocated={totalAllocated}
                  remaining={remaining}
                  allocatedPct={allocatedPct}
                  onChange={onBudgetChange}
                />
              </div>

              <ChecklistAndAuditRow
                checklist={state.checklist}
                completedChecklist={completedChecklist}
                revisionNotes={state.revisionNotes}
                devilsAdvocate={devilsAdvocate}
                onChecklistChange={onChecklistChange}
              />
            </>
          )}
        </div>
      </div>

      <CanvasToolbar
        tool={tool}
        zoom={zoom}
        onSelectTool={setTool}
        onZoomChange={setZoom}
      />
    </div>
  );
}
