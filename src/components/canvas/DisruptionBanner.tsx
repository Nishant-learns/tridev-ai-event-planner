"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, Share2 } from "lucide-react";
import type { DisruptionProposal } from "@/lib/schema";

interface Props {
  proposal: DisruptionProposal;
  onApply: () => void;
  onReject: () => void;
}

/**
 * Displays a live change / disruption impact proposal with explicit Apply/Reject
 * controls and a copyable visitor announcement draft.
 */
export function DisruptionBanner({ proposal, onApply, onReject }: Props) {
  const [copied, setCopied] = useState(false);

  const copyAnnouncement = async (text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-label="Live disruption proposal"
      className="stitch-node-shadow rounded-xl border border-[#FDD663]/50 bg-[#1E1F22] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FDD663]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>Live Change Proposal · {proposal.extractedFact}</span>
          </div>
          <ul className="list-disc space-y-0.5 pl-5 text-xs text-[#E3E3E3]">
            {proposal.impactSummary.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <p className="text-[11px] text-[#FDD663]/90">
            <strong>Devil&apos;s Advocate: </strong>
            {proposal.devilsAdvocateNote}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onReject}
            className="rounded-full border border-[#2D2F34] bg-[#131314] px-3 py-1.5 text-xs font-medium text-[#E3E3E3] hover:bg-[#282A2E]"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={onApply}
            className="inline-flex items-center gap-1 rounded-full bg-[#FDD663] px-3.5 py-1.5 text-xs font-semibold text-[#332200] hover:opacity-90"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Apply changes
          </button>
        </div>
      </div>

      {proposal.visitorAnnouncementDraft && (
        <div className="mt-3 rounded-lg border border-[#2D2F34] bg-[#131314] p-2.5 text-xs">
          <div className="mb-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A0A6AD]">
              <Share2 className="h-3 w-3" aria-hidden="true" />
              Draft visitor announcement
            </span>
            <button
              type="button"
              onClick={() => copyAnnouncement(proposal.visitorAnnouncementDraft || "")}
              className="inline-flex items-center gap-1 text-[11px] text-[#A8C7FA] hover:underline"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              {copied ? "Copied" : "Copy text"}
            </button>
          </div>
          <p className="text-[#E3E3E3]">{proposal.visitorAnnouncementDraft}</p>
        </div>
      )}
    </section>
  );
}
