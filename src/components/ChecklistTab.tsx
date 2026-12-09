"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ChecklistItem, ChecklistStatus } from "@/lib/schema";

interface Props {
  items: ChecklistItem[];
  onChange: (next: ChecklistItem[]) => void;
}

const STATUS_STYLES: Record<ChecklistStatus, string> = {
  PLANNED: "border-white/15 bg-white/5 text-zinc-300",
  IN_PROGRESS: "border-sky-500/35 bg-sky-500/10 text-sky-300",
  COMPLETED: "border-teal-500/35 bg-teal-500/10 text-teal-200",
  VERIFIED: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  BLOCKED: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  NEEDS_CONFIRMATION: "border-amber-500/40 bg-amber-500/10 text-amber-300",
};

export function ChecklistTab({ items, onChange }: Props) {
  const [filterPriority, setFilterPriority] = useState<string>("ALL");

  const updateItem = (id: string, patch: Partial<ChecklistItem>) => {
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addItem = () => {
    onChange([
      ...items,
      {
        id: `chk-${Math.random().toString(36).slice(2, 7)}`,
        parentGroup: "General Readiness",
        task: "New operational check",
        priority: "High",
        owner: "Ops Lead",
        dueWindow: "Before doors open",
        dependencies: [],
        verificationMethod: "Independent role sign-off",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };

  const visible =
    filterPriority === "ALL"
      ? items
      : items.filter((i) => i.priority === filterPriority);

  const groups = Array.from(new Set(visible.map((i) => i.parentGroup || "General")));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Operational Readiness Checklist (Anti-FOMO)
          </h2>
          <p className="text-xs text-zinc-400">
            Completed is not the same as Verified—use the verification method before marking Verified.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterPriority}
            aria-label="Filter checklist by priority"
            onChange={(e) => setFilterPriority(e.target.value)}
            className="rounded-lg border border-white/12 bg-[#0d1016] px-2.5 py-1.5 text-xs text-zinc-200"
          >
            <option value="ALL">All priorities</option>
            <option value="Critical">Critical only</option>
            <option value="High">High only</option>
            <option value="Normal">Normal only</option>
          </select>

          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/14"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
            Add task
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
          No checklist tasks matching filter.
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((groupName) => {
            const groupItems = visible.filter(
              (i) => (i.parentGroup || "General") === groupName
            );
            return (
              <div
                key={groupName}
                className="rounded-xl border border-white/10 bg-[#11141b] p-3.5"
              >
                <div className="mb-2 flex items-center justify-between border-b border-white/8 pb-2">
                  <h3 className="text-xs font-semibold text-zinc-200">
                    {groupName}
                  </h3>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {groupItems.filter((g) => g.status === "VERIFIED" || g.status === "COMPLETED").length}/
                    {groupItems.length} ready
                  </span>
                </div>

                <div className="divide-y divide-white/8">
                  {groupItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <input
                          type="text"
                          value={item.task}
                          aria-label="Checklist task"
                          onChange={(e) =>
                            updateItem(item.id, { task: e.target.value })
                          }
                          className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-medium text-white focus:border-teal-400/40 focus:bg-black/30 focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] text-zinc-400">
                          <span>
                            Owner:{" "}
                            <input
                              type="text"
                              value={item.owner}
                              aria-label="Task owner"
                              onChange={(e) =>
                                updateItem(item.id, { owner: e.target.value })
                              }
                              className="w-24 rounded border border-white/10 bg-black/25 px-1.5 py-0.5 text-[11px] text-zinc-200"
                            />
                          </span>
                          <span>
                            Due:{" "}
                            <input
                              type="text"
                              value={item.dueWindow}
                              aria-label="Task due window"
                              onChange={(e) =>
                                updateItem(item.id, { dueWindow: e.target.value })
                              }
                              className="w-28 rounded border border-white/10 bg-black/25 px-1.5 py-0.5 text-[11px] text-zinc-200"
                            />
                          </span>
                          <span className="text-teal-300/90">
                            Verify: {item.verificationMethod}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            item.priority === "Critical"
                              ? "bg-rose-500/15 text-rose-300"
                              : item.priority === "High"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-white/10 text-zinc-300"
                          }`}
                        >
                          {item.priority}
                        </span>

                        <select
                          value={item.status}
                          aria-label={`Status for ${item.task}`}
                          onChange={(e) =>
                            updateItem(item.id, {
                              status: e.target.value as ChecklistStatus,
                              needsConfirmation: e.target.value === "NEEDS_CONFIRMATION",
                            })
                          }
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium ${STATUS_STYLES[item.status]}`}
                        >
                          <option value="PLANNED">Planned</option>
                          <option value="IN_PROGRESS">In progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="VERIFIED">Verified</option>
                          <option value="NEEDS_CONFIRMATION">Needs confirmation</option>
                          <option value="BLOCKED">Blocked</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Delete ${item.task}`}
                          className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
