import type {
  AuditFinding,
  BudgetItem,
  ChecklistItem,
  CustomFieldNode,
  EventBrief,
  RealityCheckReport,
  ScheduleItem,
  WorkspaceNotification,
} from "./schema.ts";

export function parseTimeMinutes(value: string): number | null {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function computeDaysUntilEvent(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 14;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatMoney(amount: number, currency: "INR" | "USD"): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(safe);
}

function sumGroupCurrency(node: CustomFieldNode): number {
  if (node.type === "currency" && typeof node.value === "number") {
    return Number.isFinite(node.value) ? node.value : 0;
  }
  if (node.type === "group" && node.children) {
    return node.children.reduce((acc, child) => acc + sumGroupCurrency(child), 0);
  }
  return 0;
}

export function extractNestedCurrencyGroups(
  fields: CustomFieldNode[],
  totalBudget: number
): RealityCheckReport["nestedGroupSums"] {
  const groups: RealityCheckReport["nestedGroupSums"] = [];
  for (const field of fields) {
    if (field.type === "group") {
      const sum = sumGroupCurrency(field);
      if (sum > 0) {
        groups.push({
          groupId: field.id,
          label: field.label,
          sum,
          exceedsTotalBudget: sum > totalBudget,
        });
      }
    }
  }
  return groups;
}

export function runRealityCheck(
  brief: EventBrief,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[]
): {
  report: RealityCheckReport;
  annotatedSchedule: ScheduleItem[];
  annotatedBudget: BudgetItem[];
  notifications: WorkspaceNotification[];
} {
  const findings: AuditFinding[] = [];
  const notifications: WorkspaceNotification[] = [];

  // 1. Budget deterministic arithmetic
  const totalAllocated = budget.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
    0
  );
  const remainingBudget = brief.budgetAmount - totalAllocated;
  const overBudgetBy = Math.max(0, totalAllocated - brief.budgetAmount);
  const perGuestCost =
    brief.expectedGuests > 0 ? Math.round(totalAllocated / brief.expectedGuests) : 0;

  const contingencyAmount = budget
    .filter(
      (b) =>
        b.priority === "Contingency" ||
        /contingenc|buffer|reserve|emergency/i.test(`${b.category} ${b.item}`)
    )
    .reduce((sum, b) => sum + (Number.isFinite(b.amount) ? b.amount : 0), 0);

  const contingencyPercent =
    brief.budgetAmount > 0
      ? Math.round((contingencyAmount / brief.budgetAmount) * 1000) / 10
      : 0;

  if (overBudgetBy > 0) {
    findings.push({
      id: "rc-budget-overrun",
      severity: "critical",
      category: "budget",
      affectedItemIds: budget.map((b) => b.id),
      observation: `Allocated budget (${formatMoney(totalAllocated, brief.currency)}) exceeds ceiling (${formatMoney(brief.budgetAmount, brief.currency)}) by ${formatMoney(overBudgetBy, brief.currency)}.`,
      whyItMatters: "Without trimming line items or increasing funds, the organizer will face an immediate cash shortfall.",
      suggestedCorrection: `Reduce variable or non-essential allocations by at least ${formatMoney(overBudgetBy, brief.currency)}.`,
      needsHumanConfirmation: true,
      source: "reality_check",
    });
    notifications.push({
      id: "notif-budget-overrun",
      severity: "critical",
      title: `Over budget by ${formatMoney(overBudgetBy, brief.currency)}`,
      detail: `Current allocations total ${formatMoney(totalAllocated, brief.currency)} against ${formatMoney(brief.budgetAmount, brief.currency)}.`,
      tabTarget: "budget",
    });
  }

  if (budget.length > 0 && contingencyPercent < 5 && brief.budgetAmount >= 5000) {
    findings.push({
      id: "rc-low-contingency",
      severity: "medium",
      category: "budget",
      affectedItemIds: [],
      observation: `Contingency reserve is ${contingencyPercent}% (${formatMoney(contingencyAmount, brief.currency)}).`,
      whyItMatters: "Events under 5% reserve frequently fail on last-minute cable, transport, or catering surcharges.",
      suggestedCorrection: "Keep at least 7–10% in an explicit Contingency Reserve row.",
      needsHumanConfirmation: false,
      source: "reality_check",
    });
  }

  // Nested currency group check (e.g., Prize Distribution)
  const nestedGroupSums = extractNestedCurrencyGroups(
    brief.customFields,
    brief.budgetAmount
  );
  for (const grp of nestedGroupSums) {
    if (grp.exceedsTotalBudget) {
      findings.push({
        id: `rc-nested-over-${grp.groupId}`,
        severity: "critical",
        category: "budget",
        affectedItemIds: [],
        observation: `Nested group "${grp.label}" sums to ${formatMoney(grp.sum, brief.currency)}, which alone exceeds total budget (${formatMoney(brief.budgetAmount, brief.currency)}).`,
        whyItMatters: "Sub-allocations leave zero funds for venue, food, or operations.",
        suggestedCorrection: `Lower sub-items in "${grp.label}" or increase total event budget.`,
        needsHumanConfirmation: true,
        source: "reality_check",
      });
    }
  }

  // 2. Schedule validation & resource overlap
  const invalidTimeSlots: string[] = [];
  const outOfWindowSlots: string[] = [];
  const conflictScheduleIds = new Set<string>();
  const windowStart = brief.startTime ? parseTimeMinutes(brief.startTime) : null;
  const windowEnd = brief.endTime ? parseTimeMinutes(brief.endTime) : null;

  const parsed = schedule.map((slot) => {
    const start = parseTimeMinutes(slot.startTime);
    const end = parseTimeMinutes(slot.endTime);
    if (start === null || end === null || end <= start) {
      invalidTimeSlots.push(slot.id);
      conflictScheduleIds.add(slot.id);
    } else {
      if (
        (windowStart !== null && start < windowStart) ||
        (windowEnd !== null && end > windowEnd)
      ) {
        outOfWindowSlots.push(slot.id);
      }
    }
    return { slot, start, end };
  });

  if (invalidTimeSlots.length > 0) {
    findings.push({
      id: "rc-invalid-times",
      severity: "critical",
      category: "schedule",
      affectedItemIds: invalidTimeSlots,
      observation: `${invalidTimeSlots.length} schedule item(s) have malformed HH:MM times or endTime <= startTime.`,
      whyItMatters: "Broken time blocks cause immediate run-of-show confusion.",
      suggestedCorrection: "Fix start and end times in 24h HH:MM format with end strictly after start.",
      needsHumanConfirmation: false,
      source: "reality_check",
    });
  }

  if (outOfWindowSlots.length > 0) {
    findings.push({
      id: "rc-out-of-window",
      severity: "medium",
      category: "schedule",
      affectedItemIds: outOfWindowSlots,
      observation: `${outOfWindowSlots.length} block(s) fall outside the brief's ${brief.startTime}–${brief.endTime} window.`,
      whyItMatters: "Venue access or staff shifts may not cover hours outside your declared window.",
      suggestedCorrection: "Shift activities inside the event window or extend the brief's end time.",
      needsHumanConfirmation: true,
      source: "reality_check",
    });
  }

  // Overlap detection for same resource/stage
  const scheduleOverlaps: RealityCheckReport["scheduleOverlaps"] = [];
  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const a = parsed[i];
      const b = parsed[j];
      if (a.start === null || a.end === null || b.start === null || b.end === null) continue;

      const resA = a.slot.resource.trim().toLowerCase();
      const resB = b.slot.resource.trim().toLowerCase();
      const sameResource = resA !== "" && resA === resB;
      if (!sameResource) continue;

      const overlapStart = Math.max(a.start, b.start);
      const overlapEnd = Math.min(a.end, b.end);
      if (overlapStart < overlapEnd) {
        const overlapMinutes = overlapEnd - overlapStart;
        conflictScheduleIds.add(a.slot.id);
        conflictScheduleIds.add(b.slot.id);
        scheduleOverlaps.push({
          itemAId: a.slot.id,
          itemBId: b.slot.id,
          resource: a.slot.resource,
          overlapMinutes,
          summary: `"${a.slot.title}" & "${b.slot.title}" clash on ${a.slot.resource} (${overlapMinutes}m overlap).`,
        });
      }
    }
  }

  if (scheduleOverlaps.length > 0) {
    findings.push({
      id: "rc-schedule-overlaps",
      severity: "critical",
      category: "schedule",
      affectedItemIds: Array.from(conflictScheduleIds),
      observation: scheduleOverlaps.map((o) => o.summary).join(" "),
      whyItMatters: "Two activities cannot occupy the exact same room or stage simultaneously.",
      suggestedCorrection: "Reschedule one activity or assign a separate track/venue space.",
      needsHumanConfirmation: true,
      source: "reality_check",
    });
    notifications.push({
      id: "notif-schedule-clash",
      severity: "critical",
      title: `${scheduleOverlaps.length} stage/resource clash(es) detected`,
      detail: scheduleOverlaps[0].summary,
      tabTarget: "schedule",
    });
  }

  // 3. Venue capacity check
  const capacityOverflow =
    typeof brief.venueCapacity === "number" &&
    brief.venueCapacity > 0 &&
    brief.expectedGuests > brief.venueCapacity;

  if (capacityOverflow && brief.venueCapacity) {
    findings.push({
      id: "rc-capacity-overflow",
      severity: "critical",
      category: "capacity",
      affectedItemIds: [],
      observation: `Expected guests (${brief.expectedGuests}) exceed declared venue capacity (${brief.venueCapacity}) by ${brief.expectedGuests - brief.venueCapacity}.`,
      whyItMatters: "Over-capacity creates fire-safety risk, seating shortages, and crowd bottlenecks.",
      suggestedCorrection: "Book a larger venue, cap registrations, or split into two staggered sessions.",
      needsHumanConfirmation: true,
      source: "reality_check",
    });
    notifications.push({
      id: "notif-capacity",
      severity: "critical",
      title: "Venue capacity exceeded",
      detail: `${brief.expectedGuests} guests vs ${brief.venueCapacity} max capacity.`,
      tabTarget: "reality",
    });
  }

  // 4. Missing context transparency
  const missingOptional: string[] = [];
  if (!brief.cityOrLocation.trim()) missingOptional.push("city/location");
  if (!brief.venueCapacity) missingOptional.push("venue capacity");
  if (missingOptional.length > 0) {
    findings.push({
      id: "rc-missing-context",
      severity: "low",
      category: "assumption",
      affectedItemIds: [],
      observation: `Missing optional operational info: ${missingOptional.join(", ")}.`,
      whyItMatters: "Cost estimates and crowd-safety checks remain approximate without local venue limits.",
      suggestedCorrection: "Provide venue capacity and city/location to unlock tighter Reality Checks.",
      needsHumanConfirmation: true,
      source: "reality_check",
    });
  }

  // 5. Lead time
  const daysUntilEvent = computeDaysUntilEvent(brief.date);
  if (daysUntilEvent < 0) {
    findings.push({
      id: "rc-past-date",
      severity: "high",
      category: "logistics",
      affectedItemIds: [],
      observation: `Event date (${brief.date}) is ${Math.abs(daysUntilEvent)} day(s) in the past.`,
      whyItMatters: "Timeline lead-time reminders cannot fire accurately for a past date.",
      suggestedCorrection: "Set an upcoming event date.",
      needsHumanConfirmation: true,
      source: "reality_check",
    });
  }

  // 6. Checklist unconfirmed critical items notification
  const unconfirmedCritical = checklist.filter(
    (c) => c.priority === "Critical" && (c.status === "NEEDS_CONFIRMATION" || c.status === "BLOCKED")
  );
  if (unconfirmedCritical.length > 0) {
    notifications.push({
      id: "notif-checklist-critical",
      severity: "warning",
      title: `${unconfirmedCritical.length} critical readiness item(s) awaiting confirmation`,
      detail: unconfirmedCritical[0].task,
      tabTarget: "checklist",
    });
  }

  // Annotate rows deterministically
  const annotatedSchedule = schedule.map((item) => ({
    ...item,
    evidence: conflictScheduleIds.has(item.id)
      ? ("CONFLICT" as const)
      : item.manuallyEdited
        ? ("USER_PROVIDED" as const)
        : item.evidence,
  }));

  const annotatedBudget = budget.map((item) => ({
    ...item,
    evidence:
      overBudgetBy > 0 && item.priority !== "Contingency"
        ? ("CONFLICT" as const)
        : item.manuallyEdited
          ? ("USER_PROVIDED" as const)
          : item.evidence,
  }));

  return {
    report: {
      totalAllocated,
      remainingBudget,
      overBudgetBy,
      perGuestCost,
      contingencyAmount,
      contingencyPercent,
      nestedGroupSums,
      scheduleOverlaps,
      invalidTimeSlots,
      outOfWindowSlots,
      capacityOverflow,
      daysUntilEvent,
      findings,
      lastRunAt: new Date().toISOString(),
    },
    annotatedSchedule,
    annotatedBudget,
    notifications,
  };
}
