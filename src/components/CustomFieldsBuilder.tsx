"use client";

import { ChevronDown, ChevronRight, FolderPlus, Plus, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/reality-check";
import type { CustomFieldNode, CustomFieldType } from "@/lib/schema";

interface Props {
  nodes: CustomFieldNode[];
  currency: "INR" | "USD";
  onChange: (next: CustomFieldNode[]) => void;
  depth?: number;
}

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

function computeCurrencySubtotal(node: CustomFieldNode): number {
  if (node.type === "currency" && typeof node.value === "number") {
    return Number.isFinite(node.value) ? node.value : 0;
  }
  if (node.type === "group" && node.children) {
    return node.children.reduce((acc, c) => acc + computeCurrencySubtotal(c), 0);
  }
  return 0;
}

export function CustomFieldsBuilder({
  nodes,
  currency,
  onChange,
  depth = 0,
}: Props) {
  const updateNode = (id: string, patch: Partial<CustomFieldNode>) => {
    onChange(
      nodes.map((n) => (n.id === id ? { ...n, ...patch } : n))
    );
  };

  const removeNode = (id: string) => {
    onChange(nodes.filter((n) => n.id !== id));
  };

  const addField = (type: CustomFieldType) => {
    const newNode: CustomFieldNode =
      type === "group"
        ? {
            id: makeId("grp"),
            label: "New Nested Group",
            type: "group",
            value: "",
            collapsed: false,
            children: [
              {
                id: makeId("fld"),
                label: "Sub-item 1",
                type: "currency",
                value: 5000,
              },
            ],
          }
        : {
            id: makeId("fld"),
            label: "Custom Requirement",
            type,
            value: type === "number" || type === "currency" ? 0 : type === "boolean" ? true : "",
          };
    onChange([...nodes, newNode]);
  };

  return (
    <div className={depth > 0 ? "mt-2 space-y-2 border-l border-white/10 pl-2.5" : "space-y-2"}>
      {nodes.map((node) => {
        const groupTotal = node.type === "group" ? computeCurrencySubtotal(node) : 0;

        return (
          <div
            key={node.id}
            className="rounded-lg border border-white/10 bg-[#14171f]/90 p-2 text-xs"
          >
            <div className="flex items-center gap-1.5">
              {node.type === "group" && (
                <button
                  type="button"
                  onClick={() => updateNode(node.id, { collapsed: !node.collapsed })}
                  aria-label={node.collapsed ? `Expand ${node.label}` : `Collapse ${node.label}`}
                  className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                >
                  {node.collapsed ? (
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                  )}
                </button>
              )}

              <input
                type="text"
                value={node.label}
                aria-label="Field label"
                placeholder="Label (e.g. Prize Distribution)"
                onChange={(e) => updateNode(node.id, { label: e.target.value })}
                className="min-w-0 flex-1 rounded border border-white/10 bg-black/30 px-2 py-1 text-xs font-medium text-zinc-100 placeholder:text-zinc-500"
              />

              <select
                value={node.type}
                aria-label="Field type"
                onChange={(e) => {
                  const nextType = e.target.value as CustomFieldType;
                  updateNode(node.id, {
                    type: nextType,
                    value:
                      nextType === "number" || nextType === "currency"
                        ? Number(node.value) || 0
                        : nextType === "boolean"
                          ? Boolean(node.value)
                          : "",
                    children: nextType === "group" ? node.children ?? [] : undefined,
                  });
                }}
                className="rounded border border-white/10 bg-[#0e1015] px-1.5 py-1 text-[11px] text-zinc-300"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="currency">Currency</option>
                <option value="date">Date</option>
                <option value="time">Time</option>
                <option value="boolean">Yes/No</option>
                <option value="group">Group</option>
              </select>

              <button
                type="button"
                onClick={() => removeNode(node.id)}
                aria-label={`Remove ${node.label}`}
                className="rounded p-1 text-zinc-500 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Value input for leaf nodes */}
            {node.type !== "group" && (
              <div className="mt-1.5">
                {node.type === "boolean" ? (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={Boolean(node.value)}
                      onChange={(e) => updateNode(node.id, { value: e.target.checked })}
                      className="h-3.5 w-3.5 accent-teal-400"
                    />
                    <span>{node.value ? "Required / Yes" : "Optional / No"}</span>
                  </label>
                ) : (
                  <input
                    type={
                      node.type === "number" || node.type === "currency"
                        ? "number"
                        : node.type === "date"
                          ? "date"
                          : node.type === "time"
                            ? "time"
                            : "text"
                    }
                    value={String(node.value)}
                    aria-label={`${node.label} value`}
                    placeholder={
                      node.type === "currency"
                        ? `Amount (${currency})`
                        : node.type === "number"
                          ? "0"
                          : "Value"
                    }
                    onChange={(e) =>
                      updateNode(node.id, {
                        value:
                          node.type === "number" || node.type === "currency"
                            ? Number(e.target.value)
                            : e.target.value,
                      })
                    }
                    className="w-full rounded border border-white/10 bg-black/30 px-2 py-1 font-mono text-xs text-zinc-100 tabular-nums placeholder:text-zinc-500"
                  />
                )}
              </div>
            )}

            {/* Recursive children for group nodes */}
            {node.type === "group" && (
              <div className="mt-1.5">
                {groupTotal > 0 && (
                  <div className="mb-1 flex items-center justify-between text-[11px] text-teal-300/90">
                    <span>Group subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(groupTotal, currency)}
                    </span>
                  </div>
                )}
                {!node.collapsed && (
                  <CustomFieldsBuilder
                    nodes={node.children ?? []}
                    currency={currency}
                    depth={depth + 1}
                    onChange={(nextChildren) =>
                      updateNode(node.id, { children: nextChildren })
                    }
                  />
                )}
              </div>
            )}
          </div>
        );
      })}

      <div className="flex flex-wrap gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => addField("text")}
          className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/5 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-white/10"
        >
          <Plus className="h-3 w-3" strokeWidth={1.6} />
          Add field
        </button>
        {depth < 2 && (
          <button
            type="button"
            onClick={() => addField("group")}
            className="inline-flex items-center gap-1 rounded-md border border-teal-500/25 bg-teal-500/10 px-2 py-1 text-[11px] font-medium text-teal-200 transition-colors hover:bg-teal-500/20"
          >
            <FolderPlus className="h-3 w-3" strokeWidth={1.6} />
            Add nested group
          </button>
        )}
      </div>
    </div>
  );
}
