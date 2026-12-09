"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Loader2,
  RefreshCw,
} from "lucide-react";

export interface StageState {
  id: "mastermind" | "workhorse" | "audit" | "revise";
  title: string;
  subtitle: string;
  status: "idle" | "running" | "done" | "flagged" | "error";
  detail: string;
}

export function AgentWorkflowStrip({
  stages,
  errorMessage,
  onRetry,
}: {
  stages: StageState[];
  errorMessage: string | null;
  onRetry?: () => void;
}) {
  return (
    <section aria-label="TRIDEV Agent War Room Pipeline" className="space-y-2">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((stage) => {
          const borderClass =
            stage.status === "running"
              ? "border-teal-400/60 bg-teal-500/[0.06]"
              : stage.status === "flagged"
                ? "border-amber-500/45 bg-amber-500/[0.06]"
                : stage.status === "error"
                  ? "border-rose-500/50 bg-rose-500/[0.08]"
                  : stage.status === "done"
                    ? "border-emerald-500/35 bg-[#13161d]"
                    : "border-white/8 bg-[#13161d]/80";

          return (
            <div
              key={stage.id}
              className={`rounded-xl border px-3.5 py-2.5 transition-colors ${borderClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-100">
                  {stage.title}
                </span>
                {stage.status === "running" && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-300" />
                )}
                {stage.status === "done" && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.7} />
                )}
                {stage.status === "flagged" && (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.7} />
                )}
                {stage.status === "error" && (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.7} />
                )}
                {stage.status === "idle" && (
                  <CircleDashed className="h-3.5 w-3.5 text-zinc-600" strokeWidth={1.6} />
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-zinc-400">{stage.subtitle}</p>
              <p className="mt-1.5 line-clamp-2 text-xs text-zinc-200">
                {stage.detail}
              </p>
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200"
        >
          <span>{errorMessage}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-500/30"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          )}
        </div>
      )}
    </section>
  );
}
