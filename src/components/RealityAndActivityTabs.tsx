"use client";

import { AlertTriangle, CheckCircle2, Info, Play, RefreshCw } from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type { EventWorkspaceState } from "@/lib/schema";

export function OverviewTab({
  state,
  onDeploy,
  isRunning,
}: {
  state: EventWorkspaceState;
  onDeploy?: () => void;
  isRunning?: boolean;
}) {
  const { brief, mastermind, realityCheck, devilsAdvocate } = state;

  return (
    <div className="space-y-4">
      {!mastermind ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-[#11141b]/70 p-8 text-center">
          <p className="text-sm font-medium text-white">
            Ready to plan {brief.eventTitle}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Configure your brief, add custom fields or nested groups on the left, then launch Mastermind, Workhorse, and Devil&apos;s Advocate.
          </p>
          {onDeploy && (
            <button
              type="button"
              disabled={isRunning}
              onClick={onDeploy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-teal-300 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {isRunning ? "TRIDEV Running…" : "Deploy TRIDEV"}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#11141b] p-4">
              <h3 className="text-xs font-semibold text-sky-300">
                Mastermind Blueprint · Objectives &amp; Workstreams
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-200">
                {mastermind.eventObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>

              <div className="mt-3 space-y-2">
                {mastermind.workstreams.map((ws) => (
                  <div
                    key={ws.id}
                    className="rounded-lg border border-white/8 bg-black/30 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white">{ws.title}</span>
                      <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-zinc-300">
                        {ws.focus}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400">{ws.brief}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-[#11141b] p-4">
                <h3 className="text-xs font-semibold text-amber-300">
                  Missing Information &amp; Planning Assumptions
                </h3>
                {mastermind.missingInformation.length > 0 && (
                  <div className="mt-2">
                    <span className="text-[11px] font-medium text-zinc-400">
                      Needs confirmation
                    </span>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-amber-200/90">
                      {mastermind.missingInformation.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {mastermind.planningAssumptions.length > 0 && (
                  <div className="mt-3">
                    <span className="text-[11px] font-medium text-zinc-400">
                      Assumptions
                    </span>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-zinc-300">
                      {mastermind.planningAssumptions.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {realityCheck && realityCheck.nestedGroupSums.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-[#11141b] p-4">
                  <h3 className="text-xs font-semibold text-teal-300">
                    Nested Group Allocations (Calculated)
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    {realityCheck.nestedGroupSums.map((g) => (
                      <div
                        key={g.groupId}
                        className="flex items-center justify-between rounded border border-white/8 bg-black/25 px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-zinc-200">{g.label}</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            g.exceedsTotalBudget ? "text-rose-400" : "text-teal-300"
                          }`}
                        >
                          {formatMoney(g.sum, brief.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {devilsAdvocate && (
                <div className="rounded-xl border border-white/10 bg-[#11141b] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-white">
                      Devil&apos;s Advocate Verdict
                    </h3>
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      {devilsAdvocate.readinessScore}/100
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-300">
                    {devilsAdvocate.headline}
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function RealityCheckTab({
  state,
  onReAudit,
  isRunning,
}: {
  state: EventWorkspaceState;
  onReAudit: () => void;
  isRunning: boolean;
}) {
  const { realityCheck, devilsAdvocate, revisionNotes } = state;
  const combinedFindings = [
    ...(realityCheck?.findings ?? []),
    ...(devilsAdvocate?.findings ?? []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Reality Check &amp; Devil&apos;s Advocate Audit
          </h2>
          <p className="text-xs text-zinc-400">
            Deterministic JS calculations combined with Shiva&apos;s independent risk review. Manual edits trigger instant Reality Check updates.
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning || state.schedule.length === 0}
          onClick={onReAudit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
          Re-audit my edits
        </button>
      </div>

      {revisionNotes.length > 0 && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
            Corrections applied by Workhorse (v1 → v2)
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-emerald-100/90">
            {revisionNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {combinedFindings.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#11141b] p-6 text-center text-xs text-zinc-400">
          No conflicts or audit findings yet. Run Deploy TRIDEV or edit items to see live validation.
        </div>
      ) : (
        <div className="space-y-2.5">
          {combinedFindings.map((finding, idx) => (
            <div
              key={`${finding.id}-${idx}`}
              className={`rounded-xl border p-3.5 text-xs ${
                finding.severity === "critical"
                  ? "border-rose-500/35 bg-rose-500/[0.07]"
                  : finding.severity === "high" || finding.severity === "medium"
                    ? "border-amber-500/30 bg-amber-500/[0.06]"
                    : "border-white/10 bg-[#11141b]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {finding.severity === "low" ? (
                    <Info className="h-3.5 w-3.5 text-sky-300" strokeWidth={1.6} />
                  ) : (
                    <AlertTriangle
                      className={`h-3.5 w-3.5 ${
                        finding.severity === "critical"
                          ? "text-rose-400"
                          : "text-amber-400"
                      }`}
                      strokeWidth={1.6}
                    />
                  )}
                  <span className="font-semibold text-white">
                    {finding.observation}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    {finding.source === "reality_check" ? "JS Validator" : "Devil's Advocate"}
                  </span>
                  <span className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 text-[10px] uppercase text-zinc-300">
                    {finding.severity}
                  </span>
                </div>
              </div>

              <p className="mt-1.5 text-zinc-300">
                <strong className="text-zinc-200">Why it matters: </strong>
                {finding.whyItMatters}
              </p>
              <p className="mt-1 text-teal-300">
                <strong>Action: </strong>
                {finding.suggestedCorrection}
              </p>
              {finding.affectedItemIds.length > 0 && (
                <p className="mt-1 font-mono text-[11px] text-zinc-400">
                  Affected IDs: {finding.affectedItemIds.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AgentActivityTab({ state }: { state: EventWorkspaceState }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Agent Execution &amp; Change Log
          </h2>
          <p className="text-xs text-zinc-400">
            Chronological record of real API calls, deterministic checks, and manual organizer edits.
          </p>
        </div>
        {state.providerMeta && (
          <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-zinc-300">
            Provider: {state.providerMeta.provider} ({state.providerMeta.model})
          </span>
        )}
      </div>

      {state.agentLogs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
          No agent activity recorded yet.
        </div>
      ) : (
        <ol className="space-y-2">
          {state.agentLogs.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/10 bg-[#11141b] px-3.5 py-2.5 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{entry.actor}</span>
                  <span className="text-zinc-400">· {entry.action}</span>
                </div>
                <p className="text-zinc-300">{entry.summary}</p>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
