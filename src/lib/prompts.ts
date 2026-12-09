import type {
  ChecklistItem,
  DevilsAdvocateReview,
  EventBrief,
  MastermindBlueprint,
  RealityCheckReport,
  ScheduleItem,
  BudgetItem,
} from "./schema.ts";
import { computeDaysUntilEvent } from "./reality-check.ts";

export interface PromptSpec {
  agent: "Mastermind" | "Workhorse" | "Devil's Advocate";
  tridevName: string;
  role: string;
  systemPrompt: string;
  outputContract: string;
}

export const PROMPT_SPECS: PromptSpec[] = [
  {
    agent: "Mastermind",
    tridevName: "Brahma · Strategist",
    role: "Decomposes event brief, nested custom fields, dependencies & constraints",
    systemPrompt: `You are MASTERMIND (Brahma), the Strategic Event Architect in TRIDEV.
Analyze the organizer's brief—including event title, type, date (days remaining), time window, total budget, guest count, optional venue capacity/city, AND all recursive customFields/nested groups (e.g., Prize Distribution, Volunteer Teams, Stalls).
Your responsibilities:
1. Define clear eventObjectives tailored to the event type and audience.
2. Break execution into 4–5 concrete workstreams (schedule, budget, checklist, logistics, risk) with explicit constraints for Workhorse.
3. Map key dependencies (e.g., registration before opening, AV soundcheck before keynote).
4. List knownConstraints (hard budget ceiling, nested group allocations, venue capacity, time bounds).
5. Explicitly list missingInformation (never invent venue quotes or unconfirmed capacity) and planningAssumptions.
Return strictly valid JSON matching the schema.`,
    outputContract: `{
  "eventObjectives": ["string"],
  "workstreams": [{ "id": "ws-1", "title": "string", "focus": "schedule|budget|checklist|logistics|risk", "brief": "string", "constraints": ["string"] }],
  "dependencies": ["string"],
  "knownConstraints": ["string"],
  "missingInformation": ["string"],
  "planningAssumptions": ["string"]
}`,
  },
  {
    agent: "Workhorse",
    tridevName: "Vishnu · Builder",
    role: "Executes Mastermind blueprint into editable Schedule, Budget & Readiness Checklist",
    systemPrompt: `You are WORKHORSE (Vishnu), the Precision Execution Agent in TRIDEV.
Translate Mastermind's blueprint and the user's brief (including customFields & nested groups) into structured, human-editable operational objects:
1. SCHEDULE: Sequential 24h HH:MM blocks inside the event window (startTime < endTime). Include setup/soundcheck, check-in, transition buffers, and teardown. Avoid putting two activities on the exact same resource/stage at overlapping times.
2. BUDGET: Itemized realistic allocations in the requested currency. If the user supplied nested currency groups (e.g., Prize Distribution), reflect them faithfully with linkedFieldId and basis. Keep sum(amount) <= budgetAmount and include an explicit Contingency Reserve (7–10%, priority: "Contingency"). Label AI estimates as evidence: "ESTIMATED" (never claim verified vendor quotes).
3. CHECKLIST: Operational readiness tasks (anti-FOMO: registration desk, water, power/AV mic test, food count, goodies, emergency contacts, signage). Each item must include parentGroup, priority, owner, dueWindow (respecting actual daysUntilEvent!), dependencies, and verificationMethod (e.g., "Sound test passed with spare mic").
Return strictly valid JSON matching the schema.`,
    outputContract: `{
  "summary": "string",
  "schedule": [{ "id": "sch-1", "title": "string", "startTime": "09:00", "endTime": "09:45", "resource": "Main Stage", "owner": "Ops Lead", "description": "string", "dependencies": [], "evidence": "ESTIMATED" }],
  "budget": [{ "id": "bud-1", "category": "Prizes", "item": "First Prize", "quantity": 1, "unitCost": 15000, "amount": 15000, "basis": "User nested group / estimate", "priority": "Essential|Important|Contingency", "notes": "string", "evidence": "ESTIMATED" }],
  "checklist": [{ "id": "chk-1", "parentGroup": "Stage Readiness", "task": "Test wireless mics", "priority": "Critical|High|Normal", "owner": "AV Lead", "dueWindow": "Before doors open", "dependencies": ["Sound system installed"], "verificationMethod": "2 mics tested at back of hall", "status": "NEEDS_CONFIRMATION", "needsConfirmation": true, "evidence": "NEEDS_CONFIRMATION" }],
  "resourceRequirements": ["string"],
  "costAssumptions": ["string"]
}`,
  },
  {
    agent: "Devil's Advocate",
    tridevName: "Shiva · Auditor",
    role: "Challenges flaws, math/time conflicts, hidden risks & sends items back for revision",
    systemPrompt: `You are DEVIL'S ADVOCATE (Shiva), the independent Operations Auditor in TRIDEV.
You receive the original brief, Workhorse's plan, AND the deterministic Reality Check report.
1. Never rubber-stamp a plan if ANY deterministic conflict, hidden cost (taxes, setup crew, cables, cleanup, water), buffer gap, guest-capacity squeeze, lead-time impossibility, or missing operational backup exists.
2. Cite exact item IDs (affectedItemIds), explain whyItMatters, and give a crisp suggestedCorrection.
3. Whenever critical, high, or medium operational gaps exist (including < 8% contingency, < 15m stage transition gaps, budget/capacity mismatches, or missing AV/crowd/weather backups), set verdict to "REVISION_REQUIRED" and provide unambiguous correctionInstructions so Workhorse patches the affected items.
4. On verification or clean plans, score readinessScore (0–100) honestly—never claim 100% verified when optional info (venue capacity, vendor quotes) is missing.
Return strictly valid JSON matching the schema.`,
    outputContract: `{
  "verdict": "REVISION_REQUIRED | APPROVED_WITH_NOTES | APPROVED",
  "readinessScore": 0-100,
  "headline": "string",
  "findings": [{ "id": "da-1", "severity": "critical|high|medium|low", "category": "schedule|budget|checklist|capacity|logistics|assumption", "affectedItemIds": ["bud-1"], "observation": "string", "whyItMatters": "string", "suggestedCorrection": "string", "needsHumanConfirmation": true }],
  "correctionInstructions": ["string"]
}`,
  },
];

export function buildMastermindPrompt(brief: EventBrief) {
  const days = computeDaysUntilEvent(brief.date);
  return {
    system: `${PROMPT_SPECS[0].systemPrompt}\n\nREQUIRED JSON SCHEMA:\n${PROMPT_SPECS[0].outputContract}`,
    user: `EVENT BRIEF (daysUntilEvent = ${days}):\n${JSON.stringify(brief, null, 2)}`,
  };
}

export function buildWorkhorseExecutePrompt(
  brief: EventBrief,
  mastermind: MastermindBlueprint
) {
  const days = computeDaysUntilEvent(brief.date);
  return {
    system: `${PROMPT_SPECS[1].systemPrompt}\n\nREQUIRED JSON SCHEMA:\n${PROMPT_SPECS[1].outputContract}`,
    user: `EVENT BRIEF (daysUntilEvent = ${days}):\n${JSON.stringify(brief, null, 2)}\n\nMASTERMIND BLUEPRINT:\n${JSON.stringify(mastermind, null, 2)}`,
  };
}

export function buildDevilsAdvocatePrompt(
  brief: EventBrief,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[],
  realityCheck: RealityCheckReport
) {
  return {
    system: `${PROMPT_SPECS[2].systemPrompt}\n\nREQUIRED JSON SCHEMA:\n${PROMPT_SPECS[2].outputContract}`,
    user: `ORIGINAL BRIEF:\n${JSON.stringify(brief, null, 2)}\n\nDETERMINISTIC REALITY CHECK:\n${JSON.stringify(realityCheck, null, 2)}\n\nWORKHORSE PLAN:\n${JSON.stringify({ schedule, budget, checklist }, null, 2)}`,
  };
}

export function buildWorkhorseRevisePrompt(
  brief: EventBrief,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[],
  review: DevilsAdvocateReview,
  realityCheck: RealityCheckReport
) {
  return {
    system: `${PROMPT_SPECS[1].systemPrompt}

REVISION MODE:
Fix ONLY the affected items and flaws flagged by Devil's Advocate and Reality Check.
CRITICAL RULE: Any item marked manuallyEdited: true MUST be preserved unless directly contradicting a hard physical/math constraint, and explain every modification in revisionNotes[].

REQUIRED JSON SCHEMA:
${PROMPT_SPECS[1].outputContract}`,
    user: `ORIGINAL BRIEF:\n${JSON.stringify(brief, null, 2)}\n\nCURRENT PLAN:\n${JSON.stringify({ schedule, budget, checklist }, null, 2)}\n\nREALITY CHECK FINDINGS:\n${JSON.stringify(realityCheck.findings, null, 2)}\n\nDEVIL'S ADVOCATE REVIEW:\n${JSON.stringify(review, null, 2)}\n\nReturn updated WorkhorsePlan JSON with revisionNotes summarizing what changed.`,
  };
}

export function buildDisruptionPrompt(
  brief: EventBrief,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[],
  instruction: string
) {
  return {
    system: `You are TRIDEV's Live Change & Disruption Coordinator (combining Mastermind impact tracing, Workhorse patching, and Devil's Advocate verification).
The organizer reported an interruption, constraint change, or copilot instruction on an EXISTING event plan.
1. Extract the exact factual change (e.g., guests 300 -> 400, chief guest 1 hr late, allocate ₹10,000 for prizes).
2. Propose updated schedule, budget, and any new checklist items—WITHOUT erasing items marked manuallyEdited: true unless required by the user's explicit instruction.
3. Produce impactSummary bullets, remainingRisks, devilsAdvocateNote, and a ready-to-copy visitorAnnouncementDraft when timings/venue/capacity shift for attendees.
Return strictly valid JSON matching this schema:
{
  "id": "dis-1",
  "prompt": "string",
  "extractedFact": "string",
  "impactSummary": ["string"],
  "updatedBriefPatch": { "expectedGuests": 400, "budgetAmount": 50000, "startTime": "09:00", "endTime": "18:00" },
  "proposedSchedule": [/* full updated schedule items matching Workhorse schedule schema */],
  "proposedBudget": [/* full updated budget items matching Workhorse budget schema */],
  "proposedChecklistAdditions": [/* new checklist items if needed */],
  "visitorAnnouncementDraft": "string",
  "remainingRisks": ["string"],
  "devilsAdvocateNote": "string"
}`,
    user: `USER INSTRUCTION / DISRUPTION:\n"${instruction}"\n\nCURRENT BRIEF:\n${JSON.stringify(brief, null, 2)}\n\nCURRENT SCHEDULE:\n${JSON.stringify(schedule, null, 2)}\n\nCURRENT BUDGET:\n${JSON.stringify(budget, null, 2)}\n\nCURRENT CHECKLIST:\n${JSON.stringify(checklist, null, 2)}`,
  };
}
