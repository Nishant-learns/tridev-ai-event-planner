import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BRIEF_PRESETS } from "../src/lib/presets.ts";
import {
  computeDaysUntilEvent,
  extractNestedCurrencyGroups,
  formatMoney,
  parseTimeMinutes,
  runRealityCheck,
} from "../src/lib/reality-check.ts";
import {
  DevilsAdvocateReviewSchema,
  EventBriefSchema,
  MastermindBlueprintSchema,
  WorkhorsePlanSchema,
} from "../src/lib/schema.ts";
import {
  computeBriefCacheKey,
  PRELOADED_VERIFIED_RUN,
} from "../src/lib/verified-cache.ts";

describe("Reality Check Deterministic Engine", () => {
  it("parses valid 24h HH:MM times and rejects invalid inputs", () => {
    assert.equal(parseTimeMinutes("09:30"), 570);
    assert.equal(parseTimeMinutes("23:59"), 1439);
    assert.equal(parseTimeMinutes("25:00"), null);
    assert.equal(parseTimeMinutes("abc"), null);
  });

  it("formats INR and USD currencies deterministically", () => {
    assert.match(formatMoney(50000, "INR"), /50,000/);
    assert.match(formatMoney(1200, "USD"), /1,200/);
  });

  it("detects exact budget overrun and marks non-contingency lines as CONFLICT", () => {
    const brief = { ...BRIEF_PRESETS[0].brief, budgetAmount: 50000 };
    const { report, annotatedBudget, notifications } = runRealityCheck(
      brief,
      [],
      [
        {
          id: "b1",
          category: "Prizes",
          item: "Prize Pool",
          quantity: 1,
          unitCost: 30000,
          amount: 30000,
          basis: "Nested",
          priority: "Essential",
          notes: "",
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
        {
          id: "b2",
          category: "Catering",
          item: "Lunch",
          quantity: 250,
          unitCost: 100,
          amount: 25000,
          basis: "Per guest",
          priority: "Important",
          notes: "",
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
      ],
      []
    );

    assert.equal(report.totalAllocated, 55000);
    assert.equal(report.overBudgetBy, 5000);
    assert.equal(report.remainingBudget, -5000);
    assert.ok(report.findings.some((f) => f.id === "rc-budget-overrun"));
    assert.equal(annotatedBudget[0].evidence, "CONFLICT");
    assert.ok(notifications.some((n) => n.id === "notif-budget-overrun"));
  });

  it("warns when contingency reserve is below 5%", () => {
    const brief = { ...BRIEF_PRESETS[0].brief, budgetAmount: 50000 };
    const { report } = runRealityCheck(
      brief,
      [],
      [
        {
          id: "b1",
          category: "Venue",
          item: "Hall",
          quantity: 1,
          unitCost: 40000,
          amount: 40000,
          basis: "Flat",
          priority: "Essential",
          notes: "",
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
      ],
      []
    );
    assert.equal(report.contingencyPercent, 0);
    assert.ok(report.findings.some((f) => f.id === "rc-low-contingency"));
  });

  it("detects overlapping schedule blocks sharing the exact same resource", () => {
    const brief = BRIEF_PRESETS[0].brief;
    const { report, annotatedSchedule } = runRealityCheck(
      brief,
      [
        {
          id: "s1",
          title: "Keynote",
          startTime: "10:00",
          endTime: "11:30",
          resource: "Main Stage",
          owner: "Host",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
        {
          id: "s2",
          title: "Panel",
          startTime: "11:00",
          endTime: "12:00",
          resource: "Main Stage",
          owner: "Lead",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
      ],
      [],
      []
    );

    assert.equal(report.scheduleOverlaps.length, 1);
    assert.equal(report.scheduleOverlaps[0].overlapMinutes, 30);
    assert.equal(annotatedSchedule[0].evidence, "CONFLICT");
    assert.equal(annotatedSchedule[1].evidence, "CONFLICT");
  });

  it("allows concurrent sessions when resources/rooms are different", () => {
    const brief = BRIEF_PRESETS[0].brief;
    const { report } = runRealityCheck(
      brief,
      [
        {
          id: "s1",
          title: "Track A",
          startTime: "10:00",
          endTime: "11:30",
          resource: "Lab Room 1",
          owner: "Lead A",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
        {
          id: "s2",
          title: "Track B",
          startTime: "10:00",
          endTime: "11:30",
          resource: "Lab Room 2",
          owner: "Lead B",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
      ],
      [],
      []
    );

    assert.equal(report.scheduleOverlaps.length, 0);
  });

  it("flags inverted or malformed time slots and out-of-window blocks", () => {
    const brief = { ...BRIEF_PRESETS[0].brief, startTime: "09:00", endTime: "17:00" };
    const { report } = runRealityCheck(
      brief,
      [
        {
          id: "s1",
          title: "Broken Slot",
          startTime: "14:00",
          endTime: "13:00",
          resource: "Hall",
          owner: "Ops",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
        {
          id: "s2",
          title: "Late Cleanup",
          startTime: "17:00",
          endTime: "18:30",
          resource: "Hall",
          owner: "Ops",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: false,
        },
      ],
      [],
      []
    );

    assert.deepEqual(report.invalidTimeSlots, ["s1"]);
    assert.deepEqual(report.outOfWindowSlots, ["s2"]);
  });

  it("detects venue capacity overflow and missing optional context honestly", () => {
    const brief = {
      ...BRIEF_PRESETS[0].brief,
      expectedGuests: 400,
      venueCapacity: 300,
      cityOrLocation: "",
    };
    const { report } = runRealityCheck(brief, [], [], []);
    assert.equal(report.capacityOverflow, true);
    assert.ok(report.findings.some((f) => f.id === "rc-capacity-overflow"));
    assert.ok(report.findings.some((f) => f.id === "rc-missing-context"));
  });

  it("sums recursive nested currency groups and flags when a group exceeds total budget", () => {
    const brief = { ...BRIEF_PRESETS[0].brief, budgetAmount: 20000 };
    const groups = extractNestedCurrencyGroups(brief.customFields, brief.budgetAmount);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].sum, 23000);
    assert.equal(groups[0].exceedsTotalBudget, true);

    const { report } = runRealityCheck(brief, [], [], []);
    assert.ok(report.findings.some((f) => f.id.startsWith("rc-nested-over-")));
  });

  it("preserves manual edit evidence badges when no conflict exists", () => {
    const brief = BRIEF_PRESETS[0].brief;
    const { annotatedSchedule } = runRealityCheck(
      brief,
      [
        {
          id: "s1",
          title: "Manual Opening",
          startTime: "09:30",
          endTime: "10:30",
          resource: "Main Auditorium",
          owner: "Organizer",
          description: "",
          dependencies: [],
          evidence: "ESTIMATED",
          manuallyEdited: true,
        },
      ],
      [],
      []
    );
    assert.equal(annotatedSchedule[0].evidence, "USER_PROVIDED");
  });

  it("computes daysUntilEvent cleanly for valid and fallback dates", () => {
    const days = computeDaysUntilEvent("2099-01-01");
    assert.ok(days > 1000);
    assert.equal(computeDaysUntilEvent("not-a-date"), 14);
  });
});

describe("Canonical Zod Schemas & Verified Cache", () => {
  it("validates preloaded verified run against Mastermind, Workhorse, and Devil's Advocate schemas", () => {
    assert.ok(EventBriefSchema.safeParse(BRIEF_PRESETS[0].brief).success);
    assert.ok(
      MastermindBlueprintSchema.safeParse(PRELOADED_VERIFIED_RUN.mastermind).success
    );
    assert.ok(
      WorkhorsePlanSchema.safeParse(PRELOADED_VERIFIED_RUN.finalPlan).success
    );
    assert.ok(
      DevilsAdvocateReviewSchema.safeParse(PRELOADED_VERIFIED_RUN.devilsAdvocate)
        .success
    );
  });

  it("produces identical cache keys for equivalent briefs and distinct keys on edits", () => {
    const base = BRIEF_PRESETS[0].brief;
    const sameTrimmed = { ...base, eventTitle: `  ${base.eventTitle}  ` };
    const edited = { ...base, expectedGuests: base.expectedGuests + 50 };

    assert.equal(computeBriefCacheKey(base), computeBriefCacheKey(sameTrimmed));
    assert.notEqual(computeBriefCacheKey(base), computeBriefCacheKey(edited));
  });
});
