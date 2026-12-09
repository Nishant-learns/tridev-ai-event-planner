import { z } from "zod";

export const EvidenceStatusSchema = z.enum([
  "CALCULATED",
  "ESTIMATED",
  "USER_PROVIDED",
  "NEEDS_CONFIRMATION",
  "CONFLICT",
]);
export type EvidenceStatus = z.infer<typeof EvidenceStatusSchema>;

export const CustomFieldTypeSchema = z.enum([
  "text",
  "number",
  "currency",
  "date",
  "time",
  "boolean",
  "group",
]);
export type CustomFieldType = z.infer<typeof CustomFieldTypeSchema>;

export interface CustomFieldNode {
  id: string;
  label: string;
  type: CustomFieldType;
  value: string | number | boolean;
  children?: CustomFieldNode[];
  collapsed?: boolean;
}

export const CustomFieldNodeSchema: z.ZodType<CustomFieldNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    type: CustomFieldTypeSchema,
    value: z.union([z.string(), z.number(), z.boolean()]),
    children: z.array(CustomFieldNodeSchema).optional(),
    collapsed: z.boolean().optional(),
  })
);

export const EventBriefSchema = z.object({
  eventTitle: z.string().min(1),
  eventType: z.string().min(1),
  date: z.string().min(1),
  startTime: z.string().optional().default("09:00"),
  endTime: z.string().optional().default("17:00"),
  timezone: z.string().default("Asia/Kolkata"),
  budgetAmount: z.number().nonnegative(),
  currency: z.enum(["INR", "USD"]).default("INR"),
  expectedGuests: z.number().int().positive(),
  cityOrLocation: z.string().optional().default(""),
  venueCapacity: z.number().int().positive().optional(),
  venueMode: z.enum(["indoor", "outdoor", "hybrid"]).default("indoor"),
  audienceProfile: z.string().optional().default(""),
  specialConstraints: z.string().optional().default(""),
  customFields: z.array(CustomFieldNodeSchema).default([]),
});
export type EventBrief = z.infer<typeof EventBriefSchema>;

// --- Agent 1: Mastermind (Brahma) ---
export const MastermindBlueprintSchema = z.object({
  eventObjectives: z.array(z.string()).default([]),
  workstreams: z
    .array(
      z.object({
        id: z.string().default("ws"),
        title: z.string(),
        focus: z
          .enum(["schedule", "budget", "checklist", "logistics", "risk"])
          .catch("logistics"),
        brief: z.string().default(""),
        constraints: z.array(z.string()).default([]),
      })
    )
    .min(1),
  dependencies: z.array(z.string()).default([]),
  knownConstraints: z.array(z.string()).default([]),
  missingInformation: z.array(z.string()).default([]),
  planningAssumptions: z.array(z.string()).default([]),
});
export type MastermindBlueprint = z.infer<typeof MastermindBlueprintSchema>;

// --- Agent 2: Workhorse (Vishnu) ---
export const ScheduleItemSchema = z.object({
  id: z.string().default("sch"),
  title: z.string(),
  startTime: z.string(), // HH:MM
  endTime: z.string(), // HH:MM
  resource: z.string().default("Main Hall"),
  owner: z.string().default("Ops Lead"),
  description: z.string().default(""),
  dependencies: z.array(z.string()).default([]),
  evidence: EvidenceStatusSchema.catch("ESTIMATED"),
  manuallyEdited: z.boolean().optional().default(false),
});
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;

export const BudgetItemSchema = z.object({
  id: z.string().default("bud"),
  category: z.string(),
  item: z.string(),
  quantity: z.coerce.number().nonnegative().default(1),
  unitCost: z.coerce.number().nonnegative().default(0),
  amount: z.coerce.number().nonnegative(),
  basis: z.string().default("AI estimate"),
  priority: z
    .enum(["Essential", "Important", "Contingency"])
    .catch("Important"),
  notes: z.string().default(""),
  linkedFieldId: z.string().optional(),
  evidence: EvidenceStatusSchema.catch("ESTIMATED"),
  manuallyEdited: z.boolean().optional().default(false),
});
export type BudgetItem = z.infer<typeof BudgetItemSchema>;

export const ChecklistStatusSchema = z.enum([
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "VERIFIED",
  "BLOCKED",
  "NEEDS_CONFIRMATION",
]);
export type ChecklistStatus = z.infer<typeof ChecklistStatusSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string().default("chk"),
  parentGroup: z.string().default("General Readiness"),
  task: z.string(),
  priority: z.enum(["Critical", "High", "Normal"]).catch("High"),
  owner: z.string().default("Ops Lead"),
  dueWindow: z.string().default("Before doors open"),
  dependencies: z.array(z.string()).default([]),
  verificationMethod: z.string().default("Role lead sign-off"),
  status: ChecklistStatusSchema.catch("NEEDS_CONFIRMATION"),
  needsConfirmation: z.boolean().default(true),
  evidence: EvidenceStatusSchema.catch("NEEDS_CONFIRMATION"),
  manuallyEdited: z.boolean().optional().default(false),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const WorkhorsePlanSchema = z.object({
  summary: z.string().default("Generated operational plan"),
  schedule: z.array(ScheduleItemSchema),
  budget: z.array(BudgetItemSchema),
  checklist: z.array(ChecklistItemSchema),
  resourceRequirements: z.array(z.string()).default([]),
  costAssumptions: z.array(z.string()).default([]),
  revisionNotes: z.array(z.string()).optional().default([]),
});
export type WorkhorsePlan = z.infer<typeof WorkhorsePlanSchema>;

// --- Agent 3: Devil's Advocate (Shiva) ---
export const AuditFindingSchema = z.object({
  id: z.string().default("da"),
  severity: z.enum(["critical", "high", "medium", "low"]).catch("medium"),
  category: z
    .enum(["schedule", "budget", "checklist", "capacity", "logistics", "assumption"])
    .catch("logistics"),
  affectedItemIds: z.array(z.string()).default([]),
  observation: z.string(),
  whyItMatters: z.string().default(""),
  suggestedCorrection: z.string().default(""),
  needsHumanConfirmation: z.boolean().default(false),
  source: z
    .enum(["devils_advocate", "reality_check"])
    .catch("devils_advocate"),
});
export type AuditFinding = z.infer<typeof AuditFindingSchema>;

export const DevilsAdvocateReviewSchema = z.object({
  verdict: z
    .enum(["REVISION_REQUIRED", "APPROVED_WITH_NOTES", "APPROVED"])
    .catch("APPROVED_WITH_NOTES"),
  readinessScore: z.coerce.number().min(0).max(100).default(75),
  headline: z.string().default("Independent audit completed."),
  findings: z.array(AuditFindingSchema).default([]),
  correctionInstructions: z.array(z.string()).default([]),
});
export type DevilsAdvocateReview = z.infer<typeof DevilsAdvocateReviewSchema>;

// --- Deterministic Reality Check Report ---
export interface RealityCheckReport {
  totalAllocated: number;
  remainingBudget: number;
  overBudgetBy: number;
  perGuestCost: number;
  contingencyAmount: number;
  contingencyPercent: number;
  nestedGroupSums: Array<{
    groupId: string;
    label: string;
    sum: number;
    exceedsTotalBudget: boolean;
  }>;
  scheduleOverlaps: Array<{
    itemAId: string;
    itemBId: string;
    resource: string;
    overlapMinutes: number;
    summary: string;
  }>;
  invalidTimeSlots: string[];
  outOfWindowSlots: string[];
  capacityOverflow: boolean;
  daysUntilEvent: number;
  findings: AuditFinding[];
  lastRunAt: string;
}

// --- Disruption / Copilot Proposal ---
export const DisruptionProposalSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  extractedFact: z.string(),
  impactSummary: z.array(z.string()),
  updatedBriefPatch: z
    .object({
      expectedGuests: z.number().int().positive().optional(),
      budgetAmount: z.number().nonnegative().optional(),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
    })
    .optional(),
  proposedSchedule: z.array(ScheduleItemSchema),
  proposedBudget: z.array(BudgetItemSchema),
  proposedChecklistAdditions: z.array(ChecklistItemSchema).default([]),
  visitorAnnouncementDraft: z.string().optional(),
  remainingRisks: z.array(z.string()).default([]),
  devilsAdvocateNote: z.string(),
});
export type DisruptionProposal = z.infer<typeof DisruptionProposalSchema>;

// --- Notifications & Activity ---
export interface WorkspaceNotification {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  tabTarget?: "overview" | "schedule" | "budget" | "checklist" | "reality" | "activity";
  dismissed?: boolean;
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  actor: "Mastermind" | "Workhorse" | "DevilsAdvocate" | "RealityCheck" | "User";
  action: string;
  status: "running" | "done" | "flagged" | "error";
  summary: string;
}

export interface EventWorkspaceState {
  version: 1;
  brief: EventBrief;
  mastermind: MastermindBlueprint | null;
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  resourceRequirements: string[];
  costAssumptions: string[];
  devilsAdvocate: DevilsAdvocateReview | null;
  revisionNotes: string[];
  realityCheck: RealityCheckReport | null;
  pendingDisruption: DisruptionProposal | null;
  changeHistory: Array<{ id: string; timestamp: string; summary: string }>;
  agentLogs: AgentLogEntry[];
  providerMeta: { provider: string; model: string } | null;
}
