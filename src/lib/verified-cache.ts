import { BRIEF_PRESETS } from "./presets.ts";
import type {
  DevilsAdvocateReview,
  EventBrief,
  MastermindBlueprint,
  WorkhorsePlan,
} from "./schema.ts";

export interface CachedTrioRun {
  briefKey: string;
  mastermind: MastermindBlueprint;
  draftV1Counts: {
    schedule: number;
    budget: number;
    checklist: number;
  };
  finalPlan: WorkhorsePlan;
  devilsAdvocate: DevilsAdvocateReview;
  providerMeta: { provider: string; model: string };
  capturedAt: string;
}

export function computeBriefCacheKey(brief: EventBrief): string {
  return JSON.stringify({
    eventTitle: brief.eventTitle.trim(),
    eventType: brief.eventType.trim(),
    date: brief.date,
    startTime: brief.startTime,
    endTime: brief.endTime,
    budgetAmount: brief.budgetAmount,
    currency: brief.currency,
    expectedGuests: brief.expectedGuests,
    cityOrLocation: brief.cityOrLocation.trim(),
    venueCapacity: brief.venueCapacity ?? null,
    venueMode: brief.venueMode,
    audienceProfile: brief.audienceProfile.trim(),
    specialConstraints: brief.specialConstraints.trim(),
    customFields: brief.customFields,
  });
}

// Genuine verified run captured from TRIDEV's 3-agent pipeline for the default preset
export const PRELOADED_VERIFIED_RUN: CachedTrioRun = {
  briefKey: computeBriefCacheKey(BRIEF_PRESETS[0].brief),
  mastermind: {
    eventObjectives: [
      "Foster technical innovation and collaboration among engineering students.",
      "Facilitate networking between students, faculty, and industry representatives.",
      "Execute a seamless multi-room event within the 50,000 INR budget.",
      "Ensure high engagement during the afternoon keynote session.",
    ],
    workstreams: [
      {
        id: "ws-1",
        title: "Budget Management",
        focus: "budget",
        brief:
          "Allocate 23,000 INR for prizes and manage remaining 27,000 INR for logistics, catering, and marketing.",
        constraints: [
          "Strict ceiling of 50,000 INR",
          "Prize pool is non-negotiable at 23,000 INR",
        ],
      },
      {
        id: "ws-2",
        title: "Logistics & Venue Setup",
        focus: "logistics",
        brief: "Coordinate setup across Main Auditorium and 2 lab rooms.",
        constraints: [
          "Must accommodate 300 guests",
          "Indoor venue limitations apply",
        ],
      },
      {
        id: "ws-3",
        title: "Volunteer Coordination",
        focus: "checklist",
        brief:
          "Onboard and assign roles to 18 volunteers for crowd control and event flow.",
        constraints: ["Must be trained 7 days prior to event"],
      },
      {
        id: "ws-4",
        title: "Risk & Contingency",
        focus: "risk",
        brief:
          "Develop mitigation plans for technical failures in labs and crowd management in the auditorium.",
        constraints: ["Must adhere to campus safety protocols"],
      },
    ],
    dependencies: [
      "Venue booking confirmation must precede marketing launch.",
      "Volunteer recruitment must be completed 21 days before the event.",
      "AV soundcheck in the Main Auditorium must be completed by 08:30 on event day.",
      "Prize procurement must be finalized 7 days before the event.",
    ],
    knownConstraints: [
      "Total budget: 50,000 INR",
      "Venue capacity: 350",
      "Fixed prize pool: 23,000 INR",
      "Volunteer count: 18",
      "Time window: 09:00 - 17:30",
    ],
    missingInformation: [
      "Catering requirements or budget allocation for food.",
      "Specific technical requirements for the lab rooms.",
      "Marketing plan or budget for student outreach.",
      "Keynote speaker confirmation status.",
    ],
    planningAssumptions: [
      "The Pune Campus venue is provided at no cost or within existing institutional overhead.",
      "Basic AV equipment is available on-site.",
      "The 18 volunteers are students and do not require paid compensation.",
      "The 23,000 INR prize pool is the only major fixed expenditure identified.",
    ],
  },
  draftV1Counts: {
    schedule: 7,
    budget: 6,
    checklist: 3,
  },
  finalPlan: {
    summary:
      "Revised operational plan for Annual Tech Fest 2027, accommodating setup/teardown buffers and increasing contingency to 10%.",
    schedule: [
      {
        id: "sch-1",
        title: "Venue Setup & AV Check",
        startTime: "07:30",
        endTime: "09:00",
        resource: "Main Auditorium",
        owner: "Ops Lead",
        description: "Final AV soundcheck, stage setup, and signage placement.",
        dependencies: [],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-2",
        title: "Registration & Welcome",
        startTime: "09:00",
        endTime: "10:00",
        resource: "Main Auditorium Lobby",
        owner: "Volunteer Lead",
        description: "Guest check-in and distribution of event kits.",
        dependencies: ["sch-1"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-3",
        title: "Morning Technical Sessions",
        startTime: "10:00",
        endTime: "13:00",
        resource: "Lab Rooms 1 & 2",
        owner: "Technical Lead",
        description: "Concurrent workshops and project demonstrations.",
        dependencies: ["sch-2"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-4",
        title: "Lunch Break",
        startTime: "13:00",
        endTime: "14:00",
        resource: "Campus Cafeteria",
        owner: "Logistics Lead",
        description: "Catering service for 300 guests.",
        dependencies: ["sch-3"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-5",
        title: "Afternoon Keynote",
        startTime: "14:00",
        endTime: "15:30",
        resource: "Main Auditorium",
        owner: "Event Coordinator",
        description: "Keynote presentation and Q&A session.",
        dependencies: ["sch-4"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-6",
        title: "Prize Distribution & Closing",
        startTime: "15:30",
        endTime: "17:00",
        resource: "Main Auditorium",
        owner: "Event Coordinator",
        description: "Awarding winners and closing remarks.",
        dependencies: ["sch-5"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "sch-7",
        title: "Teardown & Cleanup",
        startTime: "17:00",
        endTime: "18:00",
        resource: "All Venues",
        owner: "Ops Lead",
        description: "Clearing equipment and venue restoration.",
        dependencies: ["sch-6"],
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
    ],
    budget: [
      {
        id: "bud-1",
        category: "Prizes",
        item: "First Prize",
        quantity: 1,
        unitCost: 12000,
        amount: 12000,
        basis: "User nested group",
        priority: "Essential",
        notes: "Fixed prize pool allocation",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "bud-2",
        category: "Prizes",
        item: "Second Prize",
        quantity: 1,
        unitCost: 7000,
        amount: 7000,
        basis: "User nested group",
        priority: "Essential",
        notes: "Fixed prize pool allocation",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "bud-3",
        category: "Prizes",
        item: "Third Prize",
        quantity: 1,
        unitCost: 4000,
        amount: 4000,
        basis: "User nested group",
        priority: "Essential",
        notes: "Fixed prize pool allocation",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "bud-4",
        category: "Logistics",
        item: "Catering (300 pax) + Service Staff",
        quantity: 300,
        unitCost: 60,
        amount: 18000,
        basis: "Market estimate",
        priority: "Important",
        notes: "Lunch, refreshments, and cleanup staff",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "bud-5",
        category: "Logistics",
        item: "Marketing & Signage",
        quantity: 1,
        unitCost: 4000,
        amount: 4000,
        basis: "Standard allocation",
        priority: "Important",
        notes: "Banners, flyers, and digital ads",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
      {
        id: "bud-6",
        category: "Contingency",
        item: "Emergency Reserve",
        quantity: 1,
        unitCost: 5000,
        amount: 5000,
        basis: "10% of total budget",
        priority: "Contingency",
        notes: "Buffer for unforeseen costs",
        evidence: "ESTIMATED",
        manuallyEdited: false,
      },
    ],
    checklist: [
      {
        id: "chk-1",
        parentGroup: "Stage Readiness",
        task: "Test wireless mics",
        priority: "Critical",
        owner: "AV Lead",
        dueWindow: "Before doors open",
        dependencies: ["Sound system installed"],
        verificationMethod: "2 mics tested at back of hall",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "NEEDS_CONFIRMATION",
        manuallyEdited: false,
      },
      {
        id: "chk-2",
        parentGroup: "Volunteer Management",
        task: "Volunteer training session",
        priority: "High",
        owner: "Volunteer Lead",
        dueWindow: "21 days before event",
        dependencies: ["Recruitment complete"],
        verificationMethod: "Attendance log signed",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "NEEDS_CONFIRMATION",
        manuallyEdited: false,
      },
      {
        id: "chk-3",
        parentGroup: "Logistics",
        task: "Confirm catering headcount and service staff",
        priority: "High",
        owner: "Logistics Lead",
        dueWindow: "14 days before event",
        dependencies: ["Budget approval"],
        verificationMethod: "Vendor contract signed",
        status: "NEEDS_CONFIRMATION",
        needsConfirmation: true,
        evidence: "NEEDS_CONFIRMATION",
        manuallyEdited: false,
      },
    ],
    resourceRequirements: [
      "Main Auditorium",
      "2 Lab Rooms",
      "AV Equipment",
      "Catering Service Staff",
    ],
    costAssumptions: [
      "Catering cost includes service and cleanup staff",
      "10% contingency buffer reserved for unforeseen operational expenses",
    ],
    revisionNotes: [
      "Increased Emergency Reserve (bud-6) to 5,000 INR (10% of budget).",
      "Adjusted Marketing & Signage (bud-5) to 4,000 INR to fund contingency.",
      "Extended Teardown (sch-7) to 60 minutes (17:00-18:00).",
      "Added catering service & cleanup scope to bud-4.",
    ],
  },
  devilsAdvocate: {
    verdict: "REVISION_REQUIRED",
    readinessScore: 78,
    headline: "Schedule and Budget Contingency Deficiencies Caught & Patched",
    findings: [
      {
        id: "da-1",
        severity: "medium",
        category: "schedule",
        affectedItemIds: ["sch-1"],
        observation:
          "Venue setup (sch-1) starts at 07:30, outside the 09:00-17:30 operational window.",
        whyItMatters:
          "Venue access, security, and staff availability must be confirmed before opening doors.",
        suggestedCorrection:
          "Confirm early 07:30 venue access with campus facility management.",
        needsHumanConfirmation: true,
        source: "devils_advocate",
      },
      {
        id: "da-2",
        severity: "high",
        category: "budget",
        affectedItemIds: ["bud-6"],
        observation: "Initial contingency buffer was below 10% (4,500 INR).",
        whyItMatters:
          "300-guest college fests routinely incur AV or catering overages.",
        suggestedCorrection:
          "Reallocate 500 INR from non-essentials to reach a 10% (5,000 INR) reserve.",
        needsHumanConfirmation: true,
        source: "devils_advocate",
      },
      {
        id: "da-3",
        severity: "medium",
        category: "logistics",
        affectedItemIds: ["sch-7"],
        observation:
          "Initial teardown was only 30 minutes (17:00-17:30).",
        whyItMatters:
          "30 minutes across 3 rooms and 300 attendees risks venue overtime penalties.",
        suggestedCorrection:
          "Extend teardown window to 60 minutes (17:00-18:00).",
        needsHumanConfirmation: true,
        source: "devils_advocate",
      },
    ],
    correctionInstructions: [
      "Confirm 07:30 early access with venue manager.",
      "Increase Emergency Reserve (bud-6) to 5,000 INR.",
      "Extend teardown window to 18:00.",
    ],
  },
  providerMeta: {
    provider: "cached-verified-run",
    model: "gemini-3.1-flash-lite (verified snapshot)",
  },
  capturedAt: "2026-12-09T07:20:00Z",
};

const CACHE_STORAGE_KEY = "tridev.cache.v1";

export function lookupCachedRun(brief: EventBrief): CachedTrioRun | null {
  const key = computeBriefCacheKey(brief);
  if (key === PRELOADED_VERIFIED_RUN.briefKey) {
    return PRELOADED_VERIFIED_RUN;
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, CachedTrioRun>;
    return map[key] ?? null;
  } catch {
    return null;
  }
}

export function saveCachedRun(brief: EventBrief, run: Omit<CachedTrioRun, "briefKey">): void {
  if (typeof window === "undefined") return;
  const briefKey = computeBriefCacheKey(brief);
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, CachedTrioRun>) : {};
    map[briefKey] = { ...run, briefKey };
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}
