"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { RealityCheckReport, ScheduleItem } from "@/lib/schema";
import { EvidenceBadge } from "./EvidenceBadge";

interface Props {
  items: ScheduleItem[];
  realityCheck: RealityCheckReport | null;
  onChange: (next: ScheduleItem[]) => void;
}

export function ScheduleTab({ items, realityCheck, onChange }: Props) {
  const updateItem = (id: string, patch: Partial<ScheduleItem>) => {
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addItem = () => {
    const newItem: ScheduleItem = {
      id: `sch-${Math.random().toString(36).slice(2, 7)}`,
      title: "New Activity Block",
      startTime: "12:00",
      endTime: "12:45",
      resource: "Main Stage",
      owner: "Ops Lead",
      description: "Editable schedule entry",
      dependencies: [],
      evidence: "USER_PROVIDED",
      manuallyEdited: true,
    };
    onChange([...items, newItem]);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Editable Run-of-Show Schedule
          </h2>
          <p className="text-xs text-zinc-400">
            Edit times, venues, or owners directly. Reality Check detects overlapping resource/stage usage instantly.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/14"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          Add activity
        </button>
      </div>

      {realityCheck && realityCheck.scheduleOverlaps.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <strong className="font-semibold">Resource overlap detected: </strong>
          {realityCheck.scheduleOverlaps.map((o) => o.summary).join(" ")}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
          No schedule blocks yet. Deploy TRIDEV from the left rail or click &ldquo;Add activity&rdquo; to build manually.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#11141b]">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02] text-[11px] font-medium text-zinc-400">
                <th className="px-3 py-2.5">Time (24h)</th>
                <th className="px-3 py-2.5">Activity &amp; Notes</th>
                <th className="px-3 py-2.5">Resource / Venue</th>
                <th className="px-3 py-2.5">Owner</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {items.map((item, idx) => (
                <tr key={item.id} className="align-top hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <input
                        type="time"
                        value={item.startTime}
                        aria-label={`Start time for ${item.title}`}
                        onChange={(e) =>
                          updateItem(item.id, { startTime: e.target.value })
                        }
                        className="rounded border border-white/10 bg-black/30 px-1.5 py-1 font-mono text-xs text-zinc-100"
                      />
                      <span className="text-zinc-500">–</span>
                      <input
                        type="time"
                        value={item.endTime}
                        aria-label={`End time for ${item.title}`}
                        onChange={(e) =>
                          updateItem(item.id, { endTime: e.target.value })
                        }
                        className="rounded border border-white/10 bg-black/30 px-1.5 py-1 font-mono text-xs text-zinc-100"
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={item.title}
                      aria-label="Activity title"
                      onChange={(e) =>
                        updateItem(item.id, { title: e.target.value })
                      }
                      className="w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-white hover:border-white/15 focus:border-teal-400/50 focus:bg-black/30 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.description}
                      aria-label="Activity notes"
                      onChange={(e) =>
                        updateItem(item.id, { description: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 text-[11px] text-zinc-400 hover:border-white/12 focus:border-teal-400/40 focus:bg-black/30 focus:text-zinc-200 focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={item.resource}
                      aria-label="Resource or stage"
                      onChange={(e) =>
                        updateItem(item.id, { resource: e.target.value })
                      }
                      className="w-36 rounded border border-white/10 bg-black/25 px-2 py-1 text-xs text-zinc-200"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={item.owner}
                      aria-label="Responsible owner"
                      onChange={(e) =>
                        updateItem(item.id, { owner: e.target.value })
                      }
                      className="w-28 rounded border border-white/10 bg-black/25 px-2 py-1 text-xs text-zinc-200"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <EvidenceBadge status={item.evidence} />
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move activity up"
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
                        aria-label="Move activity down"
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
