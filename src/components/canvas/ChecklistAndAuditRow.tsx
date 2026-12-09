"use client";

import { AlertTriangle, CheckSquare, Plus } from "lucide-react";
import type {
  ChecklistItem,
  ChecklistStatus,
  DevilsAdvocateReview,
} from "@/lib/schema";

interface Props {
  checklist: ChecklistItem[];
  completedChecklist: number;
  revisionNotes: string[];
  devilsAdvocate: DevilsAdvocateReview | null;
  onChecklistChange: (next: ChecklistItem[]) => void;
}

/**
 * Row 3 of the Stitch Canvas combining the Operational Readiness Checklist
 * and Devil's Advocate traceable critique & revision feed.
 */
export function ChecklistAndAuditRow({
  checklist,
  completedChecklist,
  revisionNotes,
  devilsAdvocate,
  onChecklistChange,
}: Props) {
  const updateRow = (id: string, patch: Partial<ChecklistItem>) => {
    onChecklistChange(
      checklist.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addRow = () => {
    onChecklistChange([
      ...checklist,
      {
        id: `chk-${Math.random().toString(36).slice(2, 7)}`,
        parentGroup: "General Readiness",
        task: "New operational readiness task",
        priority: "High",
        owner: "Ops Lead",
        dueWindow: "Before doors open",
        dependencies: [],
        verificationMethod: "Lead role sign-off",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  return (
    <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
      <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[#6DD58C]" aria-hidden="true" />
            <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
              Operational Readiness Checklist
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-[#A0A6AD] tabular-nums">
              {completedChecklist} OF {checklist.length} READY
            </span>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#6DD58C] hover:bg-[#282A2E]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Task</span>
            </button>
          </div>
        </div>

        <ul className="divide-y divide-[#232529] p-4">
          {checklist.map((item) => {
            const done = item.status === "COMPLETED" || item.status === "VERIFIED";
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={done}
                    aria-label={`Mark ${item.task} completed`}
                    onChange={(e) =>
                      updateRow(item.id, {
                        status: e.target.checked ? "COMPLETED" : "NEEDS_CONFIRMATION",
                        needsConfirmation: !e.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 cursor-pointer rounded border-[#2D2F34] bg-[#131314] accent-[#6DD58C]"
                  />
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={item.task}
                      aria-label="Checklist task"
                      onChange={(e) => updateRow(item.id, { task: e.target.value })}
                      className={`w-full rounded border border-transparent bg-transparent px-1 text-[12.5px] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none ${
                        done ? "text-[#A0A6AD] line-through" : "text-[#E3E3E3]"
                      }`}
                    />
                    <p className="px-1 text-[11px] text-[#9097A0]">
                      {item.owner} · Verify: {item.verificationMethod}
                    </p>
                  </div>
                </div>

                <select
                  value={item.status}
                  aria-label={`Status for ${item.task}`}
                  onChange={(e) =>
                    updateRow(item.id, {
                      status: e.target.value as ChecklistStatus,
                    })
                  }
                  className="rounded-md border border-[#2D2F34] bg-[#131314] px-2 py-1 font-mono text-[10.5px] text-[#E3E3E3]"
                >
                  <option value="PLANNED">PLANNED</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="NEEDS_CONFIRMATION">CONFIRM</option>
                  <option value="BLOCKED">BLOCKED</option>
                </select>
              </li>
            );
          })}
        </ul>
      </article>

      <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-6">
        <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#FDD663]" aria-hidden="true" />
            <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
              Devil&apos;s Advocate Revisions &amp; Activity
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#9097A0]">TRACEABLE LOG</span>
        </div>

        <div className="flex flex-col gap-2.5 p-4">
          {revisionNotes.length > 0 && (
            <div className="rounded-lg border border-[#6DD58C]/35 bg-[#6DD58C]/10 p-3 text-xs">
              <span className="font-semibold text-[#6DD58C]">
                Workhorse Revisions Applied (v1 → v2)
              </span>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11.5px] text-[#E3E3E3]">
                {revisionNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {devilsAdvocate?.findings.map((f) => (
            <div
              key={f.id}
              className="flex flex-col gap-1 rounded-lg border border-[#232529] bg-[#131314]/80 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#FDD663]">
                  <span className="h-2 w-2 rounded-full bg-[#FDD663]" aria-hidden="true" />
                  Devil&apos;s Advocate → Workhorse
                </span>
                <span className="font-mono text-[10.5px] text-[#9097A0] uppercase">
                  {f.severity}
                </span>
              </div>
              <p className="text-[12px] text-[#E3E3E3]">{f.observation}</p>
              <p className="text-[11px] text-[#A0A6AD]">Fix: {f.suggestedCorrection}</p>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
