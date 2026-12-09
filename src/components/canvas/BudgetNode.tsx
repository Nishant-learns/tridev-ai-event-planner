"use client";

import { CreditCard, Plus, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type { BudgetItem, EventBrief, RealityCheckReport } from "@/lib/schema";
import { EvidenceBadge } from "../EvidenceBadge";

interface Props {
  brief: EventBrief;
  budget: BudgetItem[];
  realityCheck: RealityCheckReport | null;
  totalAllocated: number;
  remaining: number;
  allocatedPct: string;
  onChange: (next: BudgetItem[]) => void;
}

/**
 * Editable Budget Summary node showing live JavaScript allocation totals,
 * remaining balance, contingency reserve, and inline line-item editing.
 */
export function BudgetNode({
  brief,
  budget,
  realityCheck,
  totalAllocated,
  remaining,
  allocatedPct,
  onChange,
}: Props) {
  const updateRow = (id: string, patch: Partial<BudgetItem>) => {
    onChange(
      budget.map((item) =>
        item.id === id ? { ...item, ...patch, manuallyEdited: true } : item
      )
    );
  };

  const addRow = () => {
    onChange([
      ...budget,
      {
        id: `bud-${Math.random().toString(36).slice(2, 7)}`,
        category: "Operations",
        item: "New Expense Line",
        quantity: 1,
        unitCost: 1000,
        amount: 1000,
        basis: "Organizer manual entry",
        priority: "Important",
        notes: "",
        evidence: "USER_PROVIDED",
        manuallyEdited: true,
      },
    ]);
  };

  return (
    <article className="stitch-node-shadow flex flex-col overflow-hidden rounded-xl border border-[#2D2F34] bg-[#1E1F22]/95 xl:col-span-5">
      <div className="flex items-center justify-between border-b border-[#232529] bg-[#282A2E]/60 px-4 py-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[#A8C7FA]" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-[#E3E3E3]">
            Budget Summary (Editable)
          </h2>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-0.5 text-[11px] font-semibold text-[#A8C7FA] hover:bg-[#282A2E]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Expense</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#232529] bg-[#131314]/80 p-3">
          <div>
            <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
              Committed
            </span>
            <p className="font-mono text-[15px] font-semibold text-[#E3E3E3] tabular-nums">
              {formatMoney(totalAllocated, brief.currency)}
            </p>
            <span
              className={`text-[11.5px] ${
                remaining < 0 ? "text-rose-400" : "text-[#6DD58C]"
              }`}
            >
              {allocatedPct}% allocated
            </span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#9097A0] uppercase">
              Remaining
            </span>
            <p
              className={`font-mono text-[15px] font-semibold tabular-nums ${
                remaining < 0 ? "text-rose-400" : "text-[#E3E3E3]"
              }`}
            >
              {formatMoney(remaining, brief.currency)}
            </p>
            <span className="text-[11.5px] text-[#A0A6AD]">
              Reserve {formatMoney(realityCheck?.contingencyAmount ?? 0, brief.currency)}
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#232529]">
          {budget.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 py-2"
            >
              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  value={item.item}
                  aria-label="Expense line item"
                  onChange={(e) => updateRow(item.id, { item: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 text-[12px] text-[#E3E3E3] hover:border-[#2D2F34] focus:border-[#A8C7FA] focus:bg-[#131314] focus:outline-none"
                />
                <span className="px-1 text-[10.5px] text-[#9097A0]">
                  {item.category} · {item.priority}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={item.amount}
                  aria-label={`Amount for ${item.item}`}
                  onChange={(e) =>
                    updateRow(item.id, {
                      amount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-24 rounded border border-[#2D2F34] bg-[#131314] px-2 py-1 text-right font-mono text-[11.5px] text-[#E3E3E3] tabular-nums focus:border-[#A8C7FA] focus:outline-none"
                />
                <EvidenceBadge status={item.evidence} compact />
                <button
                  type="button"
                  onClick={() => onChange(budget.filter((b) => b.id !== item.id))}
                  aria-label={`Delete ${item.item}`}
                  className="rounded p-1 text-[#9097A0] hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
