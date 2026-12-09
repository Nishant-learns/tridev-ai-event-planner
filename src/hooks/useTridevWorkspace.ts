"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { postAgentAction } from "@/lib/api-client";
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
  type CachedTrioRun,
  lookupCachedRun,
  PRELOADED_VERIFIED_RUN,
  saveCachedRun,
} from "@/lib/verified-cache";

export interface StageState {
  id: "mastermind" | "workhorse" | "audit" | "revise";
  title: string;
  subtitle: string;
  status: "idle" | "running" | "done" | "flagged" | "error";
  detail: string;
}

const STORAGE_KEY = "tridev.workspace.v1";

function buildStageList(
  mastermind: string,
  workhorse: string,
  audit: string,
  revise: string,
  auditFlagged = false
): StageState[] {
  return [
    {
      id: "mastermind",
      title: "1. Mastermind (Brahma)",
      subtitle: "Decompose & map constraints",
      status: mastermind === "Idle" ? "idle" : "done",
      detail: mastermind,
    },
    {
      id: "workhorse",
      title: "2. Workhorse (Vishnu)",
      subtitle: "Schedule, budget & checklist",
      status: workhorse === "Idle" ? "idle" : "done",
      detail: workhorse,
    },
    {
      id: "audit",
      title: "3. Devil's Advocate (Shiva)",
      subtitle: "AI audit + Reality Check JS",
      status: audit === "Idle" ? "idle" : auditFlagged ? "flagged" : "done",
      detail: audit,
    },
    {
      id: "revise",
      title: "4. Revision & Re-Check",
      subtitle: "Patch affected items",
      status: revise === "Idle" ? "idle" : "done",
      detail: revise,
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

function stripAiEditFlags(plan: WorkhorsePlan): WorkhorsePlan {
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
        `Loaded verified snapshot for ${brief.eventTitle} (0 tokens spent). Edit any input or enable Force live AI to re-run.`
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

/**
 * Manages canonical TRIDEV workspace state, Reality Check synchronization,
 * local persistence, verified brief caching, and sequential 3-agent orchestration.
 */
export function useTridevWorkspace() {
  const [state, setState] = useState<EventWorkspaceState>(createDefaultState);
  const [stages, setStages] = useState<StageState[]>(() =>
    buildStageList(
      `${PRELOADED_VERIFIED_RUN.mastermind.workstreams.length} workstreams mapped (verified snapshot)`,
      `${PRELOADED_VERIFIED_RUN.draftV1Counts.schedule} blocks · ${PRELOADED_VERIFIED_RUN.draftV1Counts.budget} budget lines`,
      `${PRELOADED_VERIFIED_RUN.devilsAdvocate.findings.length} issue(s) sent back to Workhorse`,
      `${PRELOADED_VERIFIED_RUN.finalPlan.revisionNotes?.length ?? 0} targeted fix(es) applied & verified`,
      PRELOADED_VERIFIED_RUN.devilsAdvocate.findings.length > 0
    )
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
              buildStageList(
                `${parsed.mastermind.workstreams.length} workstreams mapped`,
                `${parsed.schedule.length} blocks · ${parsed.budget.length} budget lines`,
                parsed.devilsAdvocate?.findings.length
                  ? `${parsed.devilsAdvocate.findings.length} issue(s) sent back to Workhorse`
                  : "Passed",
                parsed.revisionNotes?.length
                  ? `${parsed.revisionNotes.length} targeted fix(es) applied & verified`
                  : "No revision required",
                (parsed.devilsAdvocate?.findings.length ?? 0) > 0
              )
            );
          }
        }
      }
    } catch {
      // Ignore invalid stored JSON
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

  const hasCacheHit = useMemo(
    () => lookupCachedRun(state.brief) !== null,
    [state.brief]
  );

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

  const updateStage = useCallback(
    (id: StageState["id"], patch: Partial<StageState>) => {
      setStages((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
      );
    },
    []
  );

  const applyAuditUpdate = useCallback(
    (
      updater: (prev: EventWorkspaceState) => {
        brief?: EventBrief;
        schedule?: ScheduleItem[];
        budget?: BudgetItem[];
        checklist?: ChecklistItem[];
        log?: AgentLogEntry;
      }
    ) => {
      setState((prev) => {
        const patch = updater(prev);
        const brief = patch.brief ?? prev.brief;
        const schedule = patch.schedule ?? prev.schedule;
        const budget = patch.budget ?? prev.budget;
        const checklist = patch.checklist ?? prev.checklist;
        const check = runRealityCheck(brief, schedule, budget, checklist);
        return {
          ...prev,
          brief,
          schedule: check.annotatedSchedule,
          budget: check.annotatedBudget,
          checklist,
          realityCheck: check.report,
          agentLogs: patch.log
            ? [patch.log, ...prev.agentLogs].slice(0, 30)
            : prev.agentLogs,
        };
      });
    },
    []
  );

  const handleBriefChange = useCallback(
    (nextBrief: EventBrief) => applyAuditUpdate(() => ({ brief: nextBrief })),
    [applyAuditUpdate]
  );

  const handleScheduleChange = useCallback(
    (nextSchedule: ScheduleItem[]) =>
      applyAuditUpdate(() => ({
        schedule: nextSchedule,
        log: makeLog(
          "User",
          "Manual schedule edit",
          "done",
          "Updated schedule directly; Reality Check recalculated."
        ),
      })),
    [applyAuditUpdate]
  );

  const handleBudgetChange = useCallback(
    (nextBudget: BudgetItem[]) =>
      applyAuditUpdate(() => ({
        budget: nextBudget,
        log: makeLog(
          "User",
          "Manual budget edit",
          "done",
          "Recalculated total allocation and remaining balance."
        ),
      })),
    [applyAuditUpdate]
  );

  const handleChecklistChange = useCallback(
    (nextChecklist: ChecklistItem[]) =>
      applyAuditUpdate(() => ({ checklist: nextChecklist })),
    [applyAuditUpdate]
  );

  const replayCachedRun = useCallback(
    async (activeBrief: EventBrief, cached: CachedTrioRun) => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      updateStage("mastermind", { status: "running", detail: "Replaying cached Mastermind blueprint…" });
      await wait(240);
      updateStage("mastermind", {
        status: "done",
        detail: `${cached.mastermind.workstreams.length} workstreams mapped (cached)`,
      });

      updateStage("workhorse", { status: "running", detail: "Loading verified Workhorse Draft v1…" });
      await wait(240);
      updateStage("workhorse", {
        status: "done",
        detail: `${cached.draftV1Counts.schedule} blocks · ${cached.draftV1Counts.budget} budget lines`,
      });

      updateStage("audit", { status: "running", detail: "Applying Devil's Advocate & Reality Check…" });
      await wait(240);
      updateStage("audit", {
        status: cached.devilsAdvocate.findings.length > 0 ? "flagged" : "done",
        detail:
          cached.devilsAdvocate.findings.length > 0
            ? `${cached.devilsAdvocate.findings.length} issue(s) sent back to Workhorse`
            : "Passed",
      });

      updateStage("revise", { status: "running", detail: "Applying verified Workhorse revision…" });
      await wait(220);
      const revCount = cached.finalPlan.revisionNotes?.length ?? 0;
      updateStage("revise", {
        status: "done",
        detail: revCount > 0 ? `${revCount} targeted fix(es) applied & verified` : "No revision required",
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
            "Inputs unchanged — reused verified real AI run to save API rate limits & tokens."
          ),
          ...prev.agentLogs,
        ].slice(0, 30),
      }));
    },
    [updateStage]
  );

  const deployTrio = useCallback(async () => {
    setIsRunning(true);
    setErrorMessage(null);
    setStages(buildStageList("Idle", "Idle", "Idle", "Idle"));

    const activeBrief = state.brief;
    const cached = !forceLive ? lookupCachedRun(activeBrief) : null;
    if (cached) {
      await replayCachedRun(activeBrief, cached);
      setIsRunning(false);
      return;
    }

    const logs: AgentLogEntry[] = [];
    try {
      updateStage("mastermind", { status: "running", detail: "Analyzing brief & nested groups…" });
      const mmRes = await postAgentAction<MastermindBlueprint>({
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
      updateStage("mastermind", { status: "done", detail: `${mastermind.workstreams.length} workstreams mapped` });

      updateStage("workhorse", { status: "running", detail: "Generating schedule, budget & checklist…" });
      const whRes = await postAgentAction<WorkhorsePlan>({
        action: "workhorse_execute",
        brief: activeBrief,
        mastermind,
      });
      const draftV1 = stripAiEditFlags(whRes.data);
      const checkV1 = runRealityCheck(activeBrief, draftV1.schedule, draftV1.budget, draftV1.checklist);
      logs.unshift(
        makeLog("Workhorse", `Draft v1 built (${whRes.provider})`, "done", `${draftV1.schedule.length} blocks, ${draftV1.budget.length} budget lines.`),
        makeLog(
          "RealityCheck",
          "Deterministic audit v1",
          checkV1.report.findings.some((f) => f.severity === "critical") ? "flagged" : "done",
          `${checkV1.report.findings.length} rule finding(s) detected in code.`
        )
      );
      updateStage("workhorse", { status: "done", detail: `${draftV1.schedule.length} blocks · ${draftV1.budget.length} budget lines` });

      updateStage("audit", { status: "running", detail: "Auditing overlaps, budget & risks…" });
      const daRes = await postAgentAction<DevilsAdvocateReview>({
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
        detail: needsRevision ? `${reviewV1.findings.length} issue(s) sent back to Workhorse` : `Passed (${reviewV1.readinessScore}/100)`,
      });

      let finalPlan = draftV1;
      let finalCheck = checkV1;
      let finalProvider = daRes.provider;
      let finalModel = daRes.model;

      if (needsRevision) {
        updateStage("revise", { status: "running", detail: "Workhorse patching flagged items…" });
        const revRes = await postAgentAction<WorkhorsePlan>({
          action: "workhorse_revise",
          brief: activeBrief,
          schedule: checkV1.annotatedSchedule,
          budget: checkV1.annotatedBudget,
          checklist: draftV1.checklist,
          review: reviewV1,
        });
        finalPlan = stripAiEditFlags(revRes.data);
        finalCheck = runRealityCheck(activeBrief, finalPlan.schedule, finalPlan.budget, finalPlan.checklist);
        finalProvider = revRes.provider;
        finalModel = revRes.model;

        const stillCritical = finalCheck.report.findings.some((f) => f.severity === "critical");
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
          detail: stillCritical ? "Revised; critical conflicts remain" : "Patched & re-validated",
        });
      } else {
        updateStage("revise", { status: "done", detail: "No revision required" });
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
        mastermind,
        schedule: finalCheck.annotatedSchedule,
        budget: finalCheck.annotatedBudget,
        checklist: finalPlan.checklist,
        resourceRequirements: finalPlan.resourceRequirements,
        costAssumptions: finalPlan.costAssumptions,
        devilsAdvocate: reviewV1,
        revisionNotes: finalPlan.revisionNotes ?? [],
        realityCheck: finalCheck.report,
        pendingDisruption: null,
        agentLogs: [...logs],
        providerMeta: { provider: finalProvider, model: finalModel },
      }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Agent execution failed.");
      setStages((prev) =>
        prev.map((s) => (s.status === "running" ? { ...s, status: "error", detail: "Failed" } : s))
      );
    } finally {
      setIsRunning(false);
    }
  }, [forceLive, replayCachedRun, state.brief, updateStage]);

  const handleReAudit = useCallback(async () => {
    setIsRunning(true);
    setErrorMessage(null);
    updateStage("audit", { status: "running", detail: "Re-auditing organizer edits…" });
    try {
      const daRes = await postAgentAction<DevilsAdvocateReview>({
        action: "devils_advocate_review",
        brief: state.brief,
        schedule: state.schedule,
        budget: state.budget,
        checklist: state.checklist,
      });
      const check = runRealityCheck(state.brief, state.schedule, state.budget, state.checklist);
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
          makeLog("DevilsAdvocate", `Re-audited manual edits (${daRes.provider})`, flagged ? "flagged" : "done", daRes.data.headline),
          ...prev.agentLogs,
        ].slice(0, 30),
      }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Re-audit failed.");
      updateStage("audit", { status: "error", detail: "Re-audit error" });
    } finally {
      setIsRunning(false);
    }
  }, [state.brief, state.budget, state.checklist, state.schedule, updateStage]);

  const handleSubmitInstruction = useCallback(
    async (instruction: string) => {
      setIsRunning(true);
      setErrorMessage(null);
      try {
        const res = await postAgentAction<DisruptionProposal>({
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
        setErrorMessage(err instanceof Error ? err.message : "Could not analyze instruction.");
      } finally {
        setIsRunning(false);
      }
    },
    [state.brief, state.budget, state.checklist, state.schedule]
  );

  const handleApplyDisruption = useCallback(() => {
    setState((prev) => {
      const prop = prev.pendingDisruption;
      if (!prop) return prev;
      const nextBrief: EventBrief = {
        ...prev.brief,
        ...(prop.updatedBriefPatch?.expectedGuests ? { expectedGuests: prop.updatedBriefPatch.expectedGuests } : {}),
        ...(prop.updatedBriefPatch?.budgetAmount !== undefined ? { budgetAmount: prop.updatedBriefPatch.budgetAmount } : {}),
        ...(prop.updatedBriefPatch?.startTime ? { startTime: prop.updatedBriefPatch.startTime } : {}),
        ...(prop.updatedBriefPatch?.endTime ? { endTime: prop.updatedBriefPatch.endTime } : {}),
      };
      const mergedChecklist = [
        ...prev.checklist,
        ...prop.proposedChecklistAdditions.filter((add) => !prev.checklist.some((c) => c.id === add.id)),
      ];
      const check = runRealityCheck(nextBrief, prop.proposedSchedule, prop.proposedBudget, mergedChecklist);
      return {
        ...prev,
        brief: nextBrief,
        schedule: check.annotatedSchedule,
        budget: check.annotatedBudget,
        checklist: mergedChecklist,
        realityCheck: check.report,
        pendingDisruption: null,
        changeHistory: [{ id: prop.id, timestamp: new Date().toISOString(), summary: prop.extractedFact }, ...prev.changeHistory],
        agentLogs: [makeLog("User", "Applied disruption patch", "done", `Accepted changes for: ${prop.extractedFact}`), ...prev.agentLogs].slice(0, 30),
      };
    });
  }, []);

  const handleRejectDisruption = useCallback(() => {
    setState((prev) => ({
      ...prev,
      pendingDisruption: null,
      agentLogs: [makeLog("User", "Rejected proposed patch", "done", "Kept existing plan unchanged."), ...prev.agentLogs].slice(0, 30),
    }));
  }, []);

  return {
    state,
    stages,
    isRunning,
    errorMessage,
    forceLive,
    setForceLive,
    hasCacheHit,
    notifications,
    handleBriefChange,
    handleScheduleChange,
    handleBudgetChange,
    handleChecklistChange,
    deployTrio,
    handleReAudit,
    handleSubmitInstruction,
    handleApplyDisruption,
    handleRejectDisruption,
  };
}
