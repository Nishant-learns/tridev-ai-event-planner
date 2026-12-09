"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { StageState } from "@/components/AgentWorkflowStrip";
import { EditableCanvas } from "@/components/EditableCanvas";
import { LeftCommandRail } from "@/components/LeftCommandRail";
import { PromptInspectorDialog } from "@/components/PromptInspectorDialog";
import { BRIEF_PRESETS } from "@/lib/presets";
import { runRealityCheck } from "@/lib/reality-check";
import type {
  AgentLogEntry,
  BudgetItem,
  ChecklistItem,
  DevilsAdvocateReview,
  DisruptionProposal,
  EventBrief,
  EventWorkspaceState,
  MastermindBlueprint,
  ScheduleItem,
  WorkhorsePlan,
} from "@/lib/schema";

const STORAGE_KEY = "tridev.workspace.v1";

function createInitialStages(): StageState[] {
  return [
    {
      id: "mastermind",
      title: "1. Mastermind (Brahma)",
      subtitle: "Decompose & map constraints",
      status: "idle",
      detail: "Waiting for event brief",
    },
    {
      id: "workhorse",
      title: "2. Workhorse (Vishnu)",
      subtitle: "Schedule, budget & checklist",
      status: "idle",
      detail: "Idle",
    },
    {
      id: "audit",
      title: "3. Devil's Advocate (Shiva)",
      subtitle: "AI audit + Reality Check JS",
      status: "idle",
      detail: "Idle",
    },
    {
      id: "revise",
      title: "4. Revision & Re-Check",
      subtitle: "Patch affected items",
      status: "idle",
      detail: "Idle",
    },
  ];
}

function makeLog(
  actor: AgentLogEntry["actor"],
  action: string,
  status: AgentLogEntry["status"],
  summary: string
): AgentLogEntry {
  return {
    id: `log-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    status,
    summary,
  };
}

function createDefaultState(): EventWorkspaceState {
  const brief = BRIEF_PRESETS[0].brief;
  const { report } = runRealityCheck(brief, [], [], []);
  return {
    version: 1,
    brief,
    mastermind: null,
    schedule: [],
    budget: [],
    checklist: [],
    resourceRequirements: [],
    costAssumptions: [],
    devilsAdvocate: null,
    revisionNotes: [],
    realityCheck: report,
    pendingDisruption: null,
    changeHistory: [],
    agentLogs: [],
    providerMeta: null,
  };
}

async function postAgent<T>(body: Record<string, unknown>): Promise<{
  data: T;
  provider: string;
  model: string;
}> {
  const res = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: string;
    data?: T;
    provider?: string;
    model?: string;
  };
  if (!res.ok || !json.data) {
    throw new Error(json.error || `Server error (${res.status})`);
  }
  return {
    data: json.data,
    provider: json.provider || "gemini",
    model: json.model || "unknown",
  };
}

export default function TridevWorkspacePage() {
  const [state, setState] = useState<EventWorkspaceState>(createDefaultState);
  const [stages, setStages] = useState<StageState[]>(createInitialStages);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Restore saved workspace cleanly on client
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as EventWorkspaceState;
        if (parsed?.version === 1 && parsed.brief) {
          const check = runRealityCheck(
            parsed.brief,
            parsed.schedule ?? [],
            parsed.budget ?? [],
            parsed.checklist ?? []
          );
          setState({
            ...parsed,
            schedule: check.annotatedSchedule,
            budget: check.annotatedBudget,
            realityCheck: check.report,
          });
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const notifications = useMemo(() => {
    const check = runRealityCheck(
      state.brief,
      state.schedule,
      state.budget,
      state.checklist
    );
    const list = [...check.notifications];
    if (state.pendingDisruption) {
      list.unshift({
        id: "notif-pending-disruption",
        severity: "warning",
        title: "Pending disruption patch awaiting approval",
        detail: state.pendingDisruption.extractedFact,
        tabTarget: "overview",
      });
    }
    return list;
  }, [state.brief, state.schedule, state.budget, state.checklist, state.pendingDisruption]);

  const updateStage = (
    id: StageState["id"],
    patch: Partial<StageState>
  ) => {
    setStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const handleBriefChange = useCallback((nextBrief: EventBrief) => {
    setState((prev) => {
      const check = runRealityCheck(
        nextBrief,
        prev.schedule,
        prev.budget,
        prev.checklist
      );
      return {
        ...prev,
        brief: nextBrief,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        realityCheck: check.report,
      };
    });
  }, []);

  const handleScheduleChange = useCallback((nextSchedule: ScheduleItem[]) => {
    setState((prev) => {
      const check = runRealityCheck(
        prev.brief,
        nextSchedule,
        prev.budget,
        prev.checklist
      );
      return {
        ...prev,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        realityCheck: check.report,
        agentLogs: [
          makeLog("User", "Manual schedule edit", "done", "Updated schedule directly; Reality Check recalculated."),
          ...prev.agentLogs,
        ].slice(0, 30),
      };
    });
  }, []);

  const handleBudgetChange = useCallback((nextBudget: BudgetItem[]) => {
    setState((prev) => {
      const check = runRealityCheck(
        prev.brief,
        prev.schedule,
        nextBudget,
        prev.checklist
      );
      return {
        ...prev,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        realityCheck: check.report,
        agentLogs: [
          makeLog("User", "Manual budget edit", "done", "Recalculated total allocation and remaining balance."),
          ...prev.agentLogs,
        ].slice(0, 30),
      };
    });
  }, []);

  const handleChecklistChange = useCallback((nextChecklist: ChecklistItem[]) => {
    setState((prev) => {
      const check = runRealityCheck(
        prev.brief,
        prev.schedule,
        prev.budget,
        nextChecklist
      );
      return {
        ...prev,
        checklist: nextChecklist,
        realityCheck: check.report,
      };
    });
  }, []);

  const deployTrio = async () => {
    setIsRunning(true);
    setErrorMessage(null);
    setStages(createInitialStages());

    const activeBrief = state.brief;
    const logs: AgentLogEntry[] = [];

    try {
      // Step 1: Mastermind
      updateStage("mastermind", {
        status: "running",
        detail: "Analyzing brief, nested groups & constraints…",
      });
      const mmRes = await postAgent<MastermindBlueprint>({
        action: "mastermind_plan",
        brief: activeBrief,
      });
      const mastermind = mmRes.data;
      logs.unshift(
        makeLog(
          "Mastermind",
          "Blueprint created",
          "done",
          `${mastermind.workstreams.length} workstreams, ${mastermind.missingInformation.length} missing info noted.`
        )
      );
      updateStage("mastermind", {
        status: "done",
        detail: `${mastermind.workstreams.length} workstreams mapped`,
      });

      // Step 2: Workhorse Draft v1
      updateStage("workhorse", {
        status: "running",
        detail: "Generating schedule, budget split & readiness checklist…",
      });
      const whRes = await postAgent<WorkhorsePlan>({
        action: "workhorse_execute",
        brief: activeBrief,
        mastermind,
      });
      const draftV1 = whRes.data;
      const checkV1 = runRealityCheck(
        activeBrief,
        draftV1.schedule,
        draftV1.budget,
        draftV1.checklist
      );
      logs.unshift(
        makeLog(
          "Workhorse",
          "Draft v1 built",
          "done",
          `${draftV1.schedule.length} schedule blocks, ${draftV1.budget.length} budget lines, ${draftV1.checklist.length} readiness checks.`
        ),
        makeLog(
          "RealityCheck",
          "Deterministic audit v1",
          checkV1.report.findings.some((f) => f.severity === "critical")
            ? "flagged"
            : "done",
          `${checkV1.report.findings.length} rule finding(s) detected in code.`
        )
      );
      updateStage("workhorse", {
        status: "done",
        detail: `${draftV1.schedule.length} blocks · ${draftV1.budget.length} budget lines`,
      });

      // Set partial live state immediately so user sees Draft v1
      setState((prev) => ({
        ...prev,
        mastermind,
        schedule: checkV1.annotatedSchedule,
        budget: checkV1.annotatedBudget,
        checklist: draftV1.checklist,
        resourceRequirements: draftV1.resourceRequirements,
        costAssumptions: draftV1.costAssumptions,
        realityCheck: checkV1.report,
        pendingDisruption: null,
        agentLogs: [...logs],
        providerMeta: { provider: mmRes.provider, model: mmRes.model },
      }));

      // Step 3: Devil's Advocate + Reality Check
      updateStage("audit", {
        status: "running",
        detail: "Auditing overlaps, budget feasibility & hidden risks…",
      });
      const daRes = await postAgent<DevilsAdvocateReview>({
        action: "devils_advocate_review",
        brief: activeBrief,
        schedule: checkV1.annotatedSchedule,
        budget: checkV1.annotatedBudget,
        checklist: draftV1.checklist,
      });
      const reviewV1 = daRes.data;
      const needsRevision =
        reviewV1.verdict === "REVISION_REQUIRED" ||
        checkV1.report.findings.some((f) => f.severity === "critical");

      logs.unshift(
        makeLog(
          "DevilsAdvocate",
          "Audit complete",
          needsRevision ? "flagged" : "done",
          `${reviewV1.verdict}: ${reviewV1.findings.length} finding(s), readiness ${reviewV1.readinessScore}/100.`
        )
      );
      updateStage("audit", {
        status: needsRevision ? "flagged" : "done",
        detail: needsRevision
          ? `${reviewV1.findings.length} issue(s) sent back to Workhorse`
          : `Passed (${reviewV1.readinessScore}/100)`,
      });

      // Step 4: Targeted Revision (max 1 cycle)
      let finalSchedule = checkV1.annotatedSchedule;
      let finalBudget = checkV1.annotatedBudget;
      let finalChecklist = draftV1.checklist;
      let revisionNotes: string[] = [];

      if (needsRevision) {
        updateStage("revise", {
          status: "running",
          detail: "Workhorse patching flagged items…",
        });
        const revRes = await postAgent<WorkhorsePlan>({
          action: "workhorse_revise",
          brief: activeBrief,
          schedule: checkV1.annotatedSchedule,
          budget: checkV1.annotatedBudget,
          checklist: draftV1.checklist,
          review: reviewV1,
        });
        const revised = revRes.data;
        const checkV2 = runRealityCheck(
          activeBrief,
          revised.schedule,
          revised.budget,
          revised.checklist
        );
        finalSchedule = checkV2.annotatedSchedule;
        finalBudget = checkV2.annotatedBudget;
        finalChecklist = revised.checklist;
        revisionNotes = revised.revisionNotes ?? [];

        const stillCritical = checkV2.report.findings.some(
          (f) => f.severity === "critical"
        );
        logs.unshift(
          makeLog(
            "Workhorse",
            "Revision cycle complete",
            stillCritical ? "flagged" : "done",
            revisionNotes[0] || "Patched flagged items and re-validated."
          )
        );
        updateStage("revise", {
          status: stillCritical ? "flagged" : "done",
          detail: stillCritical
            ? "Revised; critical conflicts still need human decision"
            : "Patched & re-validated",
        });

        setState((prev) => ({
          ...prev,
          schedule: finalSchedule,
          budget: finalBudget,
          checklist: finalChecklist,
          resourceRequirements: revised.resourceRequirements,
          costAssumptions: revised.costAssumptions,
          devilsAdvocate: reviewV1,
          revisionNotes,
          realityCheck: checkV2.report,
          agentLogs: [...logs],
          providerMeta: { provider: revRes.provider, model: revRes.model },
        }));
      } else {
        updateStage("revise", {
          status: "done",
          detail: "No revision required",
        });
        setState((prev) => ({
          ...prev,
          devilsAdvocate: reviewV1,
          revisionNotes: [],
          agentLogs: [...logs],
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Agent execution failed.";
      setErrorMessage(msg);
      setStages((prev) =>
        prev.map((s) =>
          s.status === "running" ? { ...s, status: "error", detail: "Failed" } : s
        )
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleReAudit = async () => {
    setIsRunning(true);
    setErrorMessage(null);
    updateStage("audit", {
      status: "running",
      detail: "Re-auditing organizer edits…",
    });
    try {
      const daRes = await postAgent<DevilsAdvocateReview>({
        action: "devils_advocate_review",
        brief: state.brief,
        schedule: state.schedule,
        budget: state.budget,
        checklist: state.checklist,
      });
      const check = runRealityCheck(
        state.brief,
        state.schedule,
        state.budget,
        state.checklist
      );
      const flagged =
        daRes.data.verdict === "REVISION_REQUIRED" ||
        check.report.findings.some((f) => f.severity === "critical");
      updateStage("audit", {
        status: flagged ? "flagged" : "done",
        detail: `${daRes.data.verdict} (${daRes.data.readinessScore}/100)`,
      });
      setState((prev) => ({
        ...prev,
        devilsAdvocate: daRes.data,
        realityCheck: check.report,
        agentLogs: [
          makeLog(
            "DevilsAdvocate",
            "Re-audited manual edits",
            flagged ? "flagged" : "done",
            daRes.data.headline
          ),
          ...prev.agentLogs,
        ].slice(0, 30),
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Re-audit failed.";
      setErrorMessage(msg);
      updateStage("audit", { status: "error", detail: "Re-audit error" });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitInstruction = async (instruction: string) => {
    setIsRunning(true);
    setErrorMessage(null);
    try {
      const res = await postAgent<DisruptionProposal>({
        action: "disruption_analyze",
        brief: state.brief,
        schedule: state.schedule,
        budget: state.budget,
        checklist: state.checklist,
        instruction,
      });
      setState((prev) => ({
        ...prev,
        pendingDisruption: res.data,
        agentLogs: [
          makeLog(
            "Mastermind",
            "Live change / disruption analyzed",
            "flagged",
            `${res.data.extractedFact} — awaiting organizer approval.`
          ),
          ...prev.agentLogs,
        ].slice(0, 30),
      }));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not analyze instruction.";
      setErrorMessage(msg);
    } finally {
      setIsRunning(false);
    }
  };

  const handleApplyDisruption = () => {
    setState((prev) => {
      const prop = prev.pendingDisruption;
      if (!prop) return prev;
      const nextBrief: EventBrief = {
        ...prev.brief,
        ...(prop.updatedBriefPatch?.expectedGuests
          ? { expectedGuests: prop.updatedBriefPatch.expectedGuests }
          : {}),
        ...(prop.updatedBriefPatch?.budgetAmount !== undefined
          ? { budgetAmount: prop.updatedBriefPatch.budgetAmount }
          : {}),
        ...(prop.updatedBriefPatch?.startTime
          ? { startTime: prop.updatedBriefPatch.startTime }
          : {}),
        ...(prop.updatedBriefPatch?.endTime
          ? { endTime: prop.updatedBriefPatch.endTime }
          : {}),
      };
      const mergedChecklist = [
        ...prev.checklist,
        ...prop.proposedChecklistAdditions.filter(
          (add) => !prev.checklist.some((c) => c.id === add.id)
        ),
      ];
      const check = runRealityCheck(
        nextBrief,
        prop.proposedSchedule,
        prop.proposedBudget,
        mergedChecklist
      );
      return {
        ...prev,
        brief: nextBrief,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        checklist: mergedChecklist,
        realityCheck: check.report,
        pendingDisruption: null,
        changeHistory: [
          {
            id: prop.id,
            timestamp: new Date().toISOString(),
            summary: prop.extractedFact,
          },
          ...prev.changeHistory,
        ],
        agentLogs: [
          makeLog(
            "User",
            "Applied disruption patch",
            "done",
            `Accepted changes for: ${prop.extractedFact}`
          ),
          ...prev.agentLogs,
        ].slice(0, 30),
      };
    });
  };

  const handleRejectDisruption = () => {
    setState((prev) => ({
      ...prev,
      pendingDisruption: null,
      agentLogs: [
        makeLog("User", "Rejected proposed patch", "done", "Kept existing plan unchanged."),
        ...prev.agentLogs,
      ].slice(0, 30),
    }));
  };

  return (
    <div className="stitch-canvas flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
      <LeftCommandRail
        brief={state.brief}
        onBriefChange={handleBriefChange}
        onDeployTrio={deployTrio}
        onSubmitInstruction={handleSubmitInstruction}
        isRunning={isRunning}
        hasPlan={state.schedule.length > 0 || state.budget.length > 0}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(true)}
      />

      <EditableCanvas
        state={state}
        stages={stages}
        errorMessage={errorMessage}
        notifications={notifications}
        sidebarCollapsed={sidebarCollapsed}
        isRunning={isRunning}
        onExpandSidebar={() => setSidebarCollapsed(false)}
        onOpenPrompts={() => setPromptsOpen(true)}
        onRetry={deployTrio}
        onScheduleChange={handleScheduleChange}
        onBudgetChange={handleBudgetChange}
        onChecklistChange={handleChecklistChange}
        onReAudit={handleReAudit}
        onApplyDisruption={handleApplyDisruption}
        onRejectDisruption={handleRejectDisruption}
      />

      <PromptInspectorDialog
        open={promptsOpen}
        onClose={() => setPromptsOpen(false)}
      />
    </div>
  );
}
