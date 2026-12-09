"use client";

import { Network } from "lucide-react";
import type { StageState } from "@/hooks/useTridevWorkspace";

interface Props {
  stages: StageState[];
  isRunning: boolean;
}

/**
 * Displays live collaboration state across Mastermind, Workhorse, and Devil's Advocate.
 */
export function AgentCollaborationNode({ stages, isRunning }: Props) {
  const [mastermind, workhorse, audit, revise] = stages;

  const cards = [
    {
      name: "Mastermind (Brahma)",
      role: mastermind?.status === "running" ? "Running" : "Planning",
      detail: mastermind?.detail || "Waiting for brief",
      dotClass: "bg-[#A8C7FA]",
      roleClass: "text-[#A8C7FA]",
      active: mastermind?.status === "running",
    },
    {
      name: "Workhorse (Vishnu)",
      role: revise?.status === "running" ? "Revising" : "Execution",
      detail:
        revise?.status === "running"
          ? revise.detail
          : workhorse?.detail || "Idle",
      dotClass: "bg-[#6DD58C]",
      roleClass: "text-[#6DD58C]",
      active: workhorse?.status === "running" || revise?.status === "running",
    },
    {
      name: "Devil's Advocate (Shiva)",
      role: audit?.status === "running" ? "Auditing" : "Audit",
      detail: audit?.detail || "Idle",
      dotClass: "bg-[#FDD663]",
      roleClass: "text-[#FDD663]",
      active: audit?.status === "running",
    },
  ];

  return (
    <section
      aria-label="Agent Collaboration"
      className="stitch-node-shadow overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#A8C7FA]" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-[#E3E3E3]">
            Agent Collaboration (TRIDEV)
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#6DD58C]">
          {isRunning
            ? "EXECUTING LIVE PIPELINE…"
            : `3/3 SYNCED · ${revise?.detail || "READY"}`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.name}
            className="flex items-center gap-2.5 rounded-lg border border-[#232529] bg-[#131314]/80 px-3 py-2"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${card.dotClass} ${
                card.active ? "animate-ping" : ""
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#E3E3E3]">
                  {card.name}
                </span>
                <span className={`text-[11px] font-semibold ${card.roleClass}`}>
                  {card.role}
                </span>
              </div>
              <p className="truncate text-[12px] text-[#A0A6AD]">{card.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
