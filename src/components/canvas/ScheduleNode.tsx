"use client";

import { CalendarDays, Plus, Trash2 } from "lucide-react";
import type { RealityCheckReport, ScheduleItem } from "@/lib/schema";
import { EvidenceBadge } from "../EvidenceBadge";

interface Props {
  schedule: ScheduleItem[];
  realityCheck: RealityCheckReport | null;
  onChange: (next: ScheduleItem[]) => void;
}

/**
 * Editable Schedule Preview node with inline time/title/resource editing and
 * instant deterministic resource overlap alerts.
 */
export function ScheduleNode({ schedule, realityCheck, onChange }: Props) {
  const updateRow = (id: string, patch: Partial<ScheduleItem>) => {
    onChange(
      schedule.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addRow = () => {
    onChange([
      ...schedule,
      {
        id: `sch-${Math.random().toString(36).slice(2, 7)}`,
        title: "New Activity Block",
        startTime: "16:30",
        endTime: "17:15",
        resource: "Main Stage",
        owner: "Ops Lead",
        description: "Editable schedule block",
        dependencies: [],
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  return (
    <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#A8C7FA]" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
            Schedule Preview (Editable)
          </h2>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#A8C7FA] hover:bg-[#282A2E]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Row</span>
        </button>
      </div>

      {realityCheck && realityCheck.scheduleOverlaps.length > 0 && (
        <div
          role="alert"
          className="border-b border-rose-500/30 bg-rose-500/15 px-4 py-2 text-xs text-rose-200"
        >
          {realityCheck.scheduleOverlaps.map((o) => o.summary).join(" ")}
        </div>
      )}

      <div className="overflow-x-auto">
        <table aria-label="Editable event schedule" className="w-full border-collapse text-left">
          <thead className="border-b border-[#232529] bg-[#131314]/50">
            <tr>
              <th scope="col" className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                Time
              </th>
              <th scope="col" className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                Session / Block
              </th>
              <th scope="col" className="px-3 py-2 text-[11px] font-medium text-[#A0A6AD]">
                Zone / Owner
              </th>
              <th scope="col" className="px-3 py-2 text-right text-[11px] font-medium text-[#A0A6AD]">
                Check
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232529]">
            {schedule.map((item) => (
              <tr key={item.id} className="transition-colors hover:bg-[#282A2E]/40">
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <input
                      type="time"
                      value={item.startTime}
                      aria-label={`Start time for ${item.title}`}
                      onChange={(e) => updateRow(item.id, { startTime: e.target.value })}
                      className="rounded border border-[#2D2F34] bg-[#131314] px-1.5 py-0.5 font-mono text-[11px] text-[#E3E3E3]"
                    />
                    <span className="text-[#9097A0]">–</span>
                    <input
                      type="time"
                      value={item.endTime}
                      aria-label={`End time for ${item.title}`}
                      onChange={(e) => updateRow(item.id, { endTime: e.target.value })}
                      className="rounded border border-[#2D2F34] bg-[#131314] px-1.5 py-0.5 font-mono text-[11px] text-[#E3E3E3]"
                    />
                  </div>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={item.title}
                    aria-label="Session title"
                    onChange={(e) => updateRow(item.id, { title: e.target.value })}
                    className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-[12.5px] font-medium text-[#E3E3E3] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={item.resource}
                    aria-label="Zone or resource"
                    onChange={(e) => updateRow(item.id, { resource: e.target.value })}
                    className="w-32 rounded border border-transparent bg-transparent px-1 py-0.5 text-[11.5px] text-[#A0A6AD] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:text-[#E3E3E3] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <EvidenceBadge status={item.evidence} compact />
                    <button
                      type="button"
                      onClick={() =>
                        onChange(schedule.filter((s) => s.id !== item.id))
                      }
                      aria-label={`Remove ${item.title}`}
                      className="rounded p-1 text-[#9097A0] hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
