"use client";

import { Plus, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type { BudgetItem, EventBrief, RealityCheckReport } from "@/lib/schema";
import { EvidenceBadge } from "./EvidenceBadge";

interface Props {
  brief: EventBrief;
  items: BudgetItem[];
  realityCheck: RealityCheckReport | null;
  onChange: (next: BudgetItem[]) => void;
}

export function BudgetTab({ brief, items, realityCheck, onChange }: Props) {
  const total = realityCheck?.totalAllocated ?? 0;
  const remaining = brief.budgetAmount - total;
  const pct =
    brief.budgetAmount > 0 ? Math.min(100, Math.round((total / brief.budgetAmount) * 100)) : 0;

  const updateItem = (id: string, patch: Partial<BudgetItem>) => {
    onChange(
      items.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch, manuallyEdited: true };
        if (
          (patch.quantity !== undefined || patch.unitCost !== undefined) &&
          patch.amount === undefined
        ) {
          next.amount = Math.max(0, Math.round(next.quantity * next.unitCost));
        }
        return next;
      })
    );
  };

  const addItem = () => {
    onChange([
      ...items,
      {
        id: `bud-${Math.random().toString(36).slice(2, 7)}`,
        category: "Logistics",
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

  const removeItem = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Editable Budget Split
          </h2>
          <p className="text-xs text-zinc-400">
            All totals, remaining balance, and per-guest costs are calculated deterministically in JavaScript.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/14"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          Add expense
        </button>
      </div>

      {/* Deterministic Budget Utilization Bar */}
      <div className="rounded-xl border border-white/10 bg-[#11141b] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-zinc-300">
            Allocated{" "}
            <strong className="font-mono text-white tabular-nums">
              {formatMoney(total, brief.currency)}
            </strong>{" "}
            of{" "}
            <strong className="font-mono text-zinc-200 tabular-nums">
              {formatMoney(brief.budgetAmount, brief.currency)}
            </strong>
          </span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              remaining < 0 ? "text-rose-400" : "text-teal-300"
            }`}
          >
            {remaining < 0
              ? `Over by ${formatMoney(Math.abs(remaining), brief.currency)}`
              : `Remaining ${formatMoney(remaining, brief.currency)}`}
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full transition-all ${
              remaining < 0 ? "bg-rose-500" : "bg-teal-400"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
          No budget rows yet. Deploy TRIDEV or click &ldquo;Add expense&rdquo; to enter costs manually.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#11141b]">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02] text-[11px] font-medium text-zinc-400">
                <th className="px-3 py-2.5">Category &amp; Item</th>
                <th className="px-3 py-2.5">Qty</th>
                <th className="px-3 py-2.5">Unit Cost</th>
                <th className="px-3 py-2.5">Total ({brief.currency})</th>
                <th className="px-3 py-2.5">Basis / Priority</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {items.map((item) => (
                <tr key={item.id} className="align-top hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      value={item.category}
                      aria-label="Expense category"
                      onChange={(e) =>
                        updateItem(item.id, { category: e.target.value })
                      }
                      className="w-full rounded border border-transparent bg-transparent px-1 text-[11px] font-medium text-teal-300 focus:border-teal-400/40 focus:bg-black/30 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.item}
                      aria-label="Expense item"
                      onChange={(e) =>
                        updateItem(item.id, { item: e.target.value })
                      }
                      className="mt-0.5 w-full rounded border border-transparent bg-transparent px-1 text-xs font-semibold text-white focus:border-teal-400/40 focus:bg-black/30 focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      min={0}
                      value={item.quantity}
                      aria-label={`Quantity for ${item.item}`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          quantity: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-16 rounded border border-white/10 bg-black/30 px-2 py-1 font-mono text-xs text-white tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      min={0}
                      value={item.unitCost}
                      aria-label={`Unit cost for ${item.item}`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          unitCost: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-24 rounded border border-white/10 bg-black/30 px-2 py-1 font-mono text-xs text-white tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      min={0}
                      value={item.amount}
                      aria-label={`Total amount for ${item.item}`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          amount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-28 rounded border border-white/15 bg-black/35 px-2 py-1 font-mono text-xs font-semibold text-white tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={item.priority}
                      aria-label={`Priority for ${item.item}`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          priority: e.target.value as BudgetItem["priority"],
                        })
                      }
                      className="rounded border border-white/10 bg-[#0d1016] px-2 py-1 text-[11px] text-zinc-200"
                    >
                      <option value="Essential">Essential</option>
                      <option value="Important">Important</option>
                      <option value="Contingency">Contingency</option>
                    </select>
                    <p className="mt-1 max-w-[180px] text-[11px] text-zinc-400">
                      {item.basis}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <EvidenceBadge status={item.evidence} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Delete ${item.item}`}
                      className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
