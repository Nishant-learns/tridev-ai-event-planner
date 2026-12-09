"use client";

import { AlertTriangle, CheckCircle2, Info, RefreshCw } from "lucide-react";
import type { EventWorkspaceState } from "@/lib/schema";

interface Props {
  state: EventWorkspaceState;
  onReAudit: () => void;
  isRunning: boolean;
}

/**
 * Detailed Reality Check & Devil's Advocate audit view listing deterministic
 * calculations, AI risk findings, and Workhorse v1->v2 revision notes.
 */
export function RealityCheckPanel({ state, onReAudit, isRunning }: Props) {
  const { realityCheck, devilsAdvocate, revisionNotes } = state;
  const combinedFindings = [
    ...(realityCheck?.findings ?? []),
    ...(devilsAdvocate?.findings ?? []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#E3E3E3]">
            Reality Check &amp; Devil&apos;s Advocate Audit
          </h2>
          <p className="text-xs text-[#A0A6AD]">
            Deterministic JavaScript calculations combined with Shiva&apos;s independent risk review.
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning || state.schedule.length === 0}
          onClick={onReAudit}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD663]/40 bg-[#FDD663]/10 px-3 py-1.5 text-xs font-medium text-[#FDD663] transition-colors hover:bg-[#FDD663]/20 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Re-audit my edits
        </button>
      </div>

      {revisionNotes.length > 0 && (
        <div className="rounded-xl border border-[#6DD58C]/30 bg-[#6DD58C]/10 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6DD58C]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Corrections applied by Workhorse (v1 → v2)
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#E3E3E3]">
            {revisionNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {combinedFindings.length === 0 ? (
        <div className="rounded-xl border border-[#2D2F34] bg-[#131314] p-6 text-center text-xs text-[#A0A6AD]">
          No conflicts or audit findings yet.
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
                    ? "border-[#FDD663]/30 bg-[#FDD663]/[0.06]"
                    : "border-[#2D2F34] bg-[#131314]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {finding.severity === "low" ? (
                    <Info className="h-3.5 w-3.5 text-[#A8C7FA]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle
                      className={`h-3.5 w-3.5 ${
                        finding.severity === "critical" ? "text-rose-400" : "text-[#FDD663]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-semibold text-[#E3E3E3]">{finding.observation}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#2D2F34] bg-[#1E1F22] px-1.5 py-0.5 font-mono text-[10px] text-[#A0A6AD]">
                    {finding.source === "reality_check" ? "JS Validator" : "Devil's Advocate"}
                  </span>
                  <span className="rounded border border-[#2D2F34] bg-[#1E1F22] px-1.5 py-0.5 text-[10px] text-[#A0A6AD] uppercase">
                    {finding.severity}
                  </span>
                </div>
              </div>

              <p className="mt-1.5 text-[#A0A6AD]">
                <strong className="text-[#E3E3E3]">Why it matters: </strong>
                {finding.whyItMatters}
              </p>
              <p className="mt-1 text-[#6DD58C]">
                <strong>Action: </strong>
                {finding.suggestedCorrection}
              </p>
              {finding.affectedItemIds.length > 0 && (
                <p className="mt-1 font-mono text-[11px] text-[#9097A0]">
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
