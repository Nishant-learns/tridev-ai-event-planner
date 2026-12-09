"use client";

import { Donut, LayoutGrid } from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type { EventWorkspaceState } from "@/lib/schema";

interface Props {
  state: EventWorkspaceState;
  remaining: number;
  allocatedPct: string;
  checklistPct: number;
  criticalCount: number;
  isRunning: boolean;
  onReAudit: () => void;
  onViewFindings: () => void;
}

/**
 * Row 1 of the Stitch Canvas combining the Event Overview card and
 * deterministic Reality Check & Readiness progress meters.
 */
export function OverviewAndRealityRow({
  state,
  remaining,
  allocatedPct,
  checklistPct,
  criticalCount,
  isRunning,
  onReAudit,
  onViewFindings,
}: Props) {
  const { brief, realityCheck, devilsAdvocate } = state;

  return (
    <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
      <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-7">
        <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[#A0A6AD]" aria-hidden="true" />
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

      <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-5">
        <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
          <div className="flex items-center gap-2">
            <Donut className="h-4 w-4 text-[#6DD58C]" aria-hidden="true" />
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
          <MeterRow
            label="Budget Compliance"
            statusText={remaining < 0 ? "OVER BUDGET" : `${allocatedPct}% used`}
            statusClass={remaining < 0 ? "text-rose-400" : "text-[#6DD58C]"}
            barClass={remaining < 0 ? "bg-rose-500" : "bg-[#6DD58C]"}
            percent={Math.min(100, Number(allocatedPct) || 0)}
          />
          <MeterRow
            label="Contingency Buffer"
            statusText={`${realityCheck?.contingencyPercent ?? 0}%`}
            statusClass="text-[#A8C7FA]"
            barClass="bg-[#A8C7FA]"
            percent={Math.min(100, Math.round((realityCheck?.contingencyPercent ?? 0) * 5))}
          />
          <MeterRow
            label="Checklist Verification"
            statusText={`${checklistPct}%`}
            statusClass="text-[#FDD663]"
            barClass="bg-[#FDD663]"
            percent={checklistPct}
          />

          <div className="flex items-center justify-between border-t border-[#232529] pt-2 text-[11.5px]">
            <span className="text-[#A0A6AD]">
              Deterministic conflicts:{" "}
              <strong className={criticalCount > 0 ? "text-rose-400" : "text-[#6DD58C]"}>
                {criticalCount}
              </strong>
            </span>
            <button
              type="button"
              onClick={onViewFindings}
              className="text-[#A8C7FA] hover:underline"
            >
              View all findings →
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function MeterRow({
  label,
  statusText,
  statusClass,
  barClass,
  percent,
}: {
  label: string;
  statusText: string;
  statusClass: string;
  barClass: string;
  percent: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-[#E3E3E3]">{label}</span>
        <span className={`font-mono text-[11px] tabular-nums ${statusClass}`}>
          {statusText}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#282A2E]">
        <div
          className={`h-full rounded-full ${barClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
