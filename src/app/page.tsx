"use client";

import { useState } from "react";
import { EditableCanvas } from "@/components/EditableCanvas";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LeftCommandRail } from "@/components/LeftCommandRail";
import { PromptInspectorDialog } from "@/components/PromptInspectorDialog";
import { useTridevWorkspace } from "@/hooks/useTridevWorkspace";

/**
 * Root TRIDEV AI Event Command Center page combining the 20% Stitch command rail
 * and the 80% interactive planning canvas.
 */
export default function TridevWorkspacePage() {
  const workspace = useTridevWorkspace();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);

  return (
    <ErrorBoundary>
      <div className="stitch-dot-grid flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
        <a
          href="#main-workspace"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#A8C7FA] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#041E49]"
        >
          Skip to event workspace
        </a>

        <LeftCommandRail
          brief={workspace.state.brief}
          agentLogs={workspace.state.agentLogs}
          onBriefChange={workspace.handleBriefChange}
          onDeployTrio={workspace.deployTrio}
          onSubmitInstruction={workspace.handleSubmitInstruction}
          isRunning={workspace.isRunning}
          hasPlan={
            workspace.state.schedule.length > 0 ||
            workspace.state.budget.length > 0
          }
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(true)}
          forceLive={workspace.forceLive}
          onToggleForceLive={workspace.setForceLive}
          hasCacheHit={workspace.hasCacheHit}
        />

        <main
          id="main-workspace"
          aria-label="TRIDEV Interactive Event Workspace"
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          <div className="sr-only" aria-live="polite">
            {workspace.isRunning
              ? "TRIDEV agents are currently executing."
              : workspace.state.agentLogs[0]?.summary || "TRIDEV workspace ready."}
          </div>

          <EditableCanvas
            state={workspace.state}
            stages={workspace.stages}
            errorMessage={workspace.errorMessage}
            notifications={workspace.notifications}
            sidebarCollapsed={sidebarCollapsed}
            isRunning={workspace.isRunning}
            onExpandSidebar={() => setSidebarCollapsed(false)}
            onOpenPrompts={() => setPromptsOpen(true)}
            onRetry={workspace.deployTrio}
            onScheduleChange={workspace.handleScheduleChange}
            onBudgetChange={workspace.handleBudgetChange}
            onChecklistChange={workspace.handleChecklistChange}
            onReAudit={workspace.handleReAudit}
            onApplyDisruption={workspace.handleApplyDisruption}
            onRejectDisruption={workspace.handleRejectDisruption}
          />
        </main>

        <PromptInspectorDialog
          open={promptsOpen}
          onClose={() => setPromptsOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
}
