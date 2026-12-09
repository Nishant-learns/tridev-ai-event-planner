"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { StageState } from "@/components/AgentWorkflowStrip";
import { EditableCanvas } from "@/components/EditableCanvas";
import { ErrorBoundary } from "@/components/ErrorBoundary";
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
import {
  lookupCachedRun,
  PRELOADED_VERIFIED_RUN,
  saveCachedRun,
} from "@/lib/verified-cache";

const STORAGE_KEY = "tridev.workspace.v1";

function createCompletedStagesFromRun(
  workstreamsCount: number,
  draftCounts: { schedule: number; budget: number; checklist: number },
  findingsCount: number,
  revCount: number,
  cachedLabel: boolean
): StageState[] {
  return [
    {
      id: "mastermind",
      title: "1. Mastermind (Brahma)",
      subtitle: "Decompose & map constraints",
      status: "done",
      detail: `${workstreamsCount} workstreams mapped${cachedLabel ? " (verified snapshot)" : ""}`,
    },
    {
      id: "workhorse",
      title: "2. Workhorse (Vishnu)",
      subtitle: "Schedule, budget & checklist",
      status: "done",
      detail: `${draftCounts.schedule} blocks · ${draftCounts.budget} budget lines`,
    },
    {
      id: "audit",
      title: "3. Devil's Advocate (Shiva)",
      subtitle: "AI audit + Reality Check JS",
      status: findingsCount > 0 ? "flagged" : "done",
      detail:
        findingsCount > 0
          ? `${findingsCount} issue(s) sent back to Workhorse`
          : "Passed",
    },
    {
      id: "revise",
      title: "4. Revision & Re-Check",
      subtitle: "Patch affected items",
      status: "done",
      detail:
        revCount > 0
          ? `${revCount} targeted fix(es) applied & verified`
          : "No revision required",
    },
  ];
}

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

function normalizeAiPlan(plan: WorkhorsePlan): WorkhorsePlan {
  return {
    ...plan,
    schedule: plan.schedule.map((s) => ({ ...s, manuallyEdited: false })),
    budget: plan.budget.map((b) => ({ ...b, manuallyEdited: false })),
    checklist: plan.checklist.map((c) => ({ ...c, manuallyEdited: false })),
  };
}

function createDefaultState(): EventWorkspaceState {
  const brief = BRIEF_PRESETS[0].brief;
  const run = PRELOADED_VERIFIED_RUN;
  const check = runRealityCheck(
    brief,
    run.finalPlan.schedule,
    run.finalPlan.budget,
    run.finalPlan.checklist
  );
  return {
    version: 1,
    brief,
    mastermind: run.mastermind,
    schedule: check.annotatedSchedule,
    budget: check.annotatedBudget,
    checklist: run.finalPlan.checklist,
    resourceRequirements: run.finalPlan.resourceRequirements,
    costAssumptions: run.finalPlan.costAssumptions,
    devilsAdvocate: run.devilsAdvocate,
    revisionNotes: run.finalPlan.revisionNotes ?? [],
    realityCheck: check.report,
    pendingDisruption: null,
    changeHistory: [],
    agentLogs: [
      makeLog(
        "Mastermind",
        "Pre-loaded verified run",
        "done",
        `Loaded verified snapshot for ${brief.eventTitle} (0 tokens spent). Edit any input or enable Force Live AI to re-run.`
      ),
      makeLog(
        "DevilsAdvocate",
        "Audit & self-correction recorded",
        "flagged",
        `${run.devilsAdvocate.findings.length} issues caught in v1; ${run.finalPlan.revisionNotes?.length ?? 0} fixes applied by Workhorse.`
      ),
    ],
    providerMeta: run.providerMeta,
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
    provider: json.provider || "openrouter",
    model: json.model || "unknown",
  };
}

export default function TridevWorkspacePage() {
  const [state, setState] = useState<EventWorkspaceState>(createDefaultState);
  const [stages, setStages] = useState<StageState[]>(() =>
    createCompletedStagesFromRun(
      PRELOADED_VERIFIED_RUN.mastermind.workstreams.length,
      PRELOADED_VERIFIED_RUN.draftV1Counts,
      PRELOADED_VERIFIED_RUN.devilsAdvocate.findings.length,
      PRELOADED_VERIFIED_RUN.finalPlan.revisionNotes?.length ?? 0,
      true
    )
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [forceLive, setForceLive] = useState(false);
  const [hydrated, setHydrated] = useState(false);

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
          if (parsed.mastermind) {
            setStages(
              createCompletedStagesFromRun(
                parsed.mastermind.workstreams.length,
                {
                  schedule: parsed.schedule.length,
                  budget: parsed.budget.length,
                  checklist: parsed.checklist.length,
                },
                parsed.devilsAdvocate?.findings.length ?? 0,
                parsed.revisionNotes?.length ?? 0,
                parsed.providerMeta?.provider === "cached-verified-run"
              )
            );
          }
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

  const hasCacheHit = useMemo(() => {
    if (!hydrated) {
      return lookupCachedRun(state.brief) !== null;
    }
    return lookupCachedRun(state.brief) !== null;
  }, [state.brief, hydrated]);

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

  const updateStage = (id: StageState["id"], patch: Partial<StageState>) => {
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
          makeLog(
            "User",
            "Manual schedule edit",
            "done",
            "Updated schedule directly; Reality Check recalculated."
          ),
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
          makeLog(
            "User",
            "Manual budget edit",
            "done",
            "Recalculated total allocation and remaining balance."
          ),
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
    const cached = !forceLive ? lookupCachedRun(activeBrief) : null;

    if (cached) {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      updateStage("mastermind", {
        status: "running",
        detail: "Replaying verified Mastermind blueprint (cached)…",
      });
      await wait(280);
      updateStage("mastermind", {
        status: "done",
        detail: `${cached.mastermind.workstreams.length} workstreams mapped (cached)`,
      });

      updateStage("workhorse", {
        status: "running",
        detail: "Loading verified Workhorse Draft v1…",
      });
      await wait(280);
      updateStage("workhorse", {
        status: "done",
        detail: `${cached.draftV1Counts.schedule} blocks · ${cached.draftV1Counts.budget} budget lines`,
      });

      updateStage("audit", {
        status: "running",
        detail: "Applying Devil's Advocate & Reality Check audit…",
      });
      await wait(280);
      updateStage("audit", {
        status: cached.devilsAdvocate.findings.length > 0 ? "flagged" : "done",
        detail:
          cached.devilsAdvocate.findings.length > 0
            ? `${cached.devilsAdvocate.findings.length} issue(s) sent back to Workhorse`
            : "Passed",
      });

      updateStage("revise", {
        status: "running",
        detail: "Applying verified Workhorse revision…",
      });
      await wait(260);
      const revCount = cached.finalPlan.revisionNotes?.length ?? 0;
      updateStage("revise", {
        status: "done",
        detail:
          revCount > 0
            ? `${revCount} targeted fix(es) applied & verified`
            : "No revision required",
      });

      const check = runRealityCheck(
        activeBrief,
        cached.finalPlan.schedule,
        cached.finalPlan.budget,
        cached.finalPlan.checklist
      );
      setState((prev) => ({
        ...prev,
        mastermind: cached.mastermind,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        checklist: cached.finalPlan.checklist,
        resourceRequirements: cached.finalPlan.resourceRequirements,
        costAssumptions: cached.finalPlan.costAssumptions,
        devilsAdvocate: cached.devilsAdvocate,
        revisionNotes: cached.finalPlan.revisionNotes ?? [],
        realityCheck: check.report,
        pendingDisruption: null,
        providerMeta: {
          provider: "cached-verified-run",
          model: `${cached.providerMeta.model} (0 tokens)`,
        },
        agentLogs: [
          makeLog(
            "RealityCheck",
            "Verified brief cache hit",
            "done",
            "Inputs unchanged — reused verified real AI run to conserve API rate limits & tokens."
          ),
          ...prev.agentLogs,
        ].slice(0, 30),
      }));
      setIsRunning(false);
      return;
    }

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
          `Blueprint created (${mmRes.provider})`,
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
      const draftV1 = normalizeAiPlan(whRes.data);
      const checkV1 = runRealityCheck(
        activeBrief,
        draftV1.schedule,
        draftV1.budget,
        draftV1.checklist
      );
      logs.unshift(
        makeLog(
          "Workhorse",
          `Draft v1 built (${whRes.provider})`,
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
          `Audit complete (${daRes.provider})`,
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
      let finalPlan: WorkhorsePlan = draftV1;
      let finalCheck = checkV1;
      let finalProvider = daRes.provider;
      let finalModel = daRes.model;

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
        finalPlan = normalizeAiPlan(revRes.data);
        finalCheck = runRealityCheck(
          activeBrief,
          finalPlan.schedule,
          finalPlan.budget,
          finalPlan.checklist
        );
        finalProvider = revRes.provider;
        finalModel = revRes.model;

        const stillCritical = finalCheck.report.findings.some(
          (f) => f.severity === "critical"
        );
        logs.unshift(
          makeLog(
            "Workhorse",
            `Revision cycle complete (${revRes.provider})`,
            stillCritical ? "flagged" : "done",
            finalPlan.revisionNotes?.[0] || "Patched flagged items and re-validated."
          )
        );
        updateStage("revise", {
          status: stillCritical ? "flagged" : "done",
          detail: stillCritical
            ? "Revised; critical conflicts still need human decision"
            : "Patched & re-validated",
        });
      } else {
        updateStage("revise", {
          status: "done",
          detail: "No revision required",
        });
      }

      saveCachedRun(activeBrief, {
        mastermind,
        draftV1Counts: {
          schedule: draftV1.schedule.length,
          budget: draftV1.budget.length,
          checklist: draftV1.checklist.length,
        },
        finalPlan,
        devilsAdvocate: reviewV1,
        providerMeta: { provider: finalProvider, model: finalModel },
        capturedAt: new Date().toISOString(),
      });

      setState((prev) => ({
        ...prev,
        schedule: finalCheck.annotatedSchedule,
        budget: finalCheck.annotatedBudget,
        checklist: finalPlan.checklist,
        resourceRequirements: finalPlan.resourceRequirements,
        costAssumptions: finalPlan.costAssumptions,
        devilsAdvocate: reviewV1,
        revisionNotes: finalPlan.revisionNotes ?? [],
        realityCheck: finalCheck.report,
        agentLogs: [...logs],
        providerMeta: { provider: finalProvider, model: finalModel },
      }));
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
            `Re-audited manual edits (${daRes.provider})`,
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
            `Disruption analyzed (${res.provider})`,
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
        makeLog(
          "User",
          "Rejected proposed patch",
          "done",
          "Kept existing plan unchanged."
        ),
        ...prev.agentLogs,
      ].slice(0, 30),
    }));
  };

  return (
    <ErrorBoundary>
      <div className="stitch-canvas flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
        <a
          href="#main-workspace"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-teal-400 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-zinc-950"
        >
          Skip to event workspace
        </a>

        <LeftCommandRail
          brief={state.brief}
          agentLogs={state.agentLogs}
          onBriefChange={handleBriefChange}
          onDeployTrio={deployTrio}
          onSubmitInstruction={handleSubmitInstruction}
          isRunning={isRunning}
          hasPlan={state.schedule.length > 0 || state.budget.length > 0}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(true)}
          forceLive={forceLive}
          onToggleForceLive={setForceLive}
          hasCacheHit={hasCacheHit}
        />

        <main
          id="main-workspace"
          aria-label="TRIDEV Interactive Event Workspace"
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          <div className="sr-only" aria-live="polite">
            {isRunning
              ? "TRIDEV agents are currently executing."
              : state.agentLogs[0]?.summary || "TRIDEV workspace ready."}
          </div>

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
        </main>

        <PromptInspectorDialog
          open={promptsOpen}
          onClose={() => setPromptsOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
}
