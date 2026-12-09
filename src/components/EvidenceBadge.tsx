"use client";

import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { EvidenceStatus } from "@/lib/schema";

const CONFIG: Record<
  EvidenceStatus,
  { label: string; className: string; Icon: typeof Calculator }
> = {
  CALCULATED: {
    label: "Calculated",
    className: "border-teal-500/30 bg-teal-500/10 text-teal-300",
    Icon: Calculator,
  },
  ESTIMATED: {
    label: "Estimated",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    Icon: Sparkles,
  },
  USER_PROVIDED: {
    label: "Edited / User",
    className: "border-white/20 bg-white/10 text-zinc-200",
    Icon: UserCheck,
  },
  NEEDS_CONFIRMATION: {
    label: "Needs Confirmation",
    className: "border-amber-500/35 bg-amber-500/10 text-amber-300",
    Icon: HelpCircle,
  },
  CONFLICT: {
    label: "Conflict",
    className: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    Icon: AlertTriangle,
  },
};

export function EvidenceBadge({
  status,
  compact = false,
}: {
  status: EvidenceStatus;
  compact?: boolean;
}) {
  const { label, className, Icon } = CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={1.6} />
      {!compact && <span>{label}</span>}
    </span>
  );
}

export function VerifiedCheckBadge({ verified }: { verified: boolean }) {
  if (!verified) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
      <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
      Verified
    </span>
  );
}
