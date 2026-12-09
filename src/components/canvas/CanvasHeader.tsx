"use client";

import { useState } from "react";
import {
  Bell,
  Calendar,
  Code2,
  Download,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import type { EventBrief, WorkspaceNotification } from "@/lib/schema";

interface Props {
  brief: EventBrief;
  statusBadgeText: string;
  criticalCount: number;
  findingsCount: number;
  viewMode: "canvas" | "audit";
  notifications: WorkspaceNotification[];
  sidebarCollapsed: boolean;
  canExport: boolean;
  onExpandSidebar: () => void;
  onChangeView: (mode: "canvas" | "audit") => void;
  onOpenPrompts: () => void;
  onExport: () => void;
}

/**
 * Sticky Stitch command bar displaying event identity, Reality Check status,
 * view switcher, prompts inspector, export, and operational alerts popover.
 */
export function CanvasHeader({
  brief,
  statusBadgeText,
  criticalCount,
  findingsCount,
  viewMode,
  notifications,
  sidebarCollapsed,
  canExport,
  onExpandSidebar,
  onChangeView,
  onOpenPrompts,
  onExport,
}: Props) {
  const [showNotifs, setShowNotifs] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#2D2F34] bg-[#131314]/85 px-5 py-2.5 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={onExpandSidebar}
            aria-label="Expand sidebar"
            className="rounded-lg border border-[#2D2F34] bg-[#1E1F22] p-1.5 text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
        <h1 className="truncate text-[15px] font-semibold text-[#E3E3E3]">
          {brief.eventTitle || "Untitled Event"}
        </h1>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
            criticalCount > 0
              ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
              : "border-[#A8C7FA]/30 bg-[#A8C7FA]/15 text-[#A8C7FA]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              criticalCount > 0 ? "bg-rose-400" : "bg-[#A8C7FA]"
            }`}
            aria-hidden="true"
          />
          {statusBadgeText}
        </span>
      </div>

      <div className="relative flex shrink-0 flex-wrap items-center gap-2.5">
        <div className="hidden items-center gap-3 border-r border-[#2D2F34] pr-3 text-[#A0A6AD] xl:flex">
          <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {brief.date}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {brief.expectedGuests} expected
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Workspace view"
          className="inline-flex items-center rounded-full border border-[#2D2F34] bg-[#1E1F22] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "canvas"}
            onClick={() => onChangeView("canvas")}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              viewMode === "canvas"
                ? "bg-[#282A2E] text-[#E3E3E3]"
                : "text-[#A0A6AD] hover:text-[#E3E3E3]"
            }`}
          >
            Canvas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "audit"}
            onClick={() => onChangeView("audit")}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              viewMode === "audit"
                ? "bg-[#282A2E] text-[#E3E3E3]"
                : "text-[#A0A6AD] hover:text-[#E3E3E3]"
            }`}
          >
            Reality Check ({findingsCount})
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenPrompts}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[12px] font-medium text-[#E3E3E3] transition-colors hover:bg-[#282A2E]"
        >
          <Code2 className="h-3.5 w-3.5 text-[#A8C7FA]" aria-hidden="true" />
          <span>Prompts</span>
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[12px] font-medium text-[#E3E3E3] transition-colors hover:bg-[#282A2E] disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={() => setShowNotifs(!showNotifs)}
          aria-label={`Notifications (${notifications.length} active)`}
          aria-expanded={showNotifs}
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2D2F34] bg-[#1E1F22] text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {notifications.length > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FDD663] px-1 font-mono text-[10px] font-semibold text-[#332200]">
              {notifications.length}
            </span>
          )}
        </button>

        {showNotifs && (
          <div className="absolute top-11 right-0 z-30 w-80 rounded-xl border border-[#2D2F34] bg-[#1E1F22] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E3E3E3]">
                Operational Alerts
              </span>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                aria-label="Close alerts"
                className="text-[#A0A6AD] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#A0A6AD]">No active critical alerts.</p>
            ) : (
              <ul className="space-y-2">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-lg border border-[#2D2F34] bg-[#131314] p-2 text-xs"
                  >
                    <span
                      className={`font-semibold ${
                        n.severity === "critical" ? "text-rose-300" : "text-[#FDD663]"
                      }`}
                    >
                      {n.title}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#A0A6AD]">{n.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
