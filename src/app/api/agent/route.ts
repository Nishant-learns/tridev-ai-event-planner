import { NextResponse } from "next/server";
import { z } from "zod";

export const maxDuration = 60;
import { generateStructuredJSON } from "@/lib/ai-provider";
import {
  buildDevilsAdvocatePrompt,
  buildDisruptionPrompt,
  buildMastermindPrompt,
  buildWorkhorseExecutePrompt,
  buildWorkhorseRevisePrompt,
} from "@/lib/prompts";
import { runRealityCheck } from "@/lib/reality-check";
import {
  BudgetItemSchema,
  ChecklistItemSchema,
  DevilsAdvocateReviewSchema,
  DisruptionProposalSchema,
  EventBriefSchema,
  MastermindBlueprintSchema,
  ScheduleItemSchema,
  WorkhorsePlanSchema,
} from "@/lib/schema";

import {
  checkPayloadByteLimit,
  MAX_INSTRUCTION_LENGTH,
  sanitizeDeepStrings,
} from "@/lib/security";

const RequestBodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mastermind_plan"),
    brief: EventBriefSchema,
  }),
  z.object({
    action: z.literal("workhorse_execute"),
    brief: EventBriefSchema,
    mastermind: MastermindBlueprintSchema,
  }),
  z.object({
    action: z.literal("devils_advocate_review"),
    brief: EventBriefSchema,
    schedule: z.array(ScheduleItemSchema),
    budget: z.array(BudgetItemSchema),
    checklist: z.array(ChecklistItemSchema),
  }),
  z.object({
    action: z.literal("workhorse_revise"),
    brief: EventBriefSchema,
    schedule: z.array(ScheduleItemSchema),
    budget: z.array(BudgetItemSchema),
    checklist: z.array(ChecklistItemSchema),
    review: DevilsAdvocateReviewSchema,
  }),
  z.object({
    action: z.literal("disruption_analyze"),
    brief: EventBriefSchema,
    schedule: z.array(ScheduleItemSchema),
    budget: z.array(BudgetItemSchema),
    checklist: z.array(ChecklistItemSchema),
    instruction: z.string().min(2).max(MAX_INSTRUCTION_LENGTH),
  }),
]);

export async function POST(req: Request) {
  try {
    const rawText = await req.text().catch(() => "");
    if (!rawText) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!checkPayloadByteLimit(rawText)) {
      return NextResponse.json(
        { error: "Request payload exceeds 200 KB safety limit." },
        { status: 413 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "Malformed JSON request body." },
        { status: 400 }
      );
    }

    const sanitizedBody = sanitizeDeepStrings(rawBody, MAX_INSTRUCTION_LENGTH);
    const parsed = RequestBodySchema.safeParse(sanitizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Request validation failed.",
          details: parsed.error.issues.slice(0, 5),
        },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "mastermind_plan") {
      const prompt = buildMastermindPrompt(payload.brief);
      const res = await generateStructuredJSON({
        agentId: "mastermind",
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        schema: MastermindBlueprintSchema,
        agentLabel: "Mastermind (Brahma)",
      });
      return NextResponse.json(res);
    }

    if (payload.action === "workhorse_execute") {
      const prompt = buildWorkhorseExecutePrompt(payload.brief, payload.mastermind);
      const res = await generateStructuredJSON({
        agentId: "workhorse",
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        schema: WorkhorsePlanSchema,
        agentLabel: "Workhorse (Vishnu)",
      });
      return NextResponse.json(res);
    }

    if (payload.action === "devils_advocate_review") {
      const { report } = runRealityCheck(
        payload.brief,
        payload.schedule,
        payload.budget,
        payload.checklist
      );
      const prompt = buildDevilsAdvocatePrompt(
        payload.brief,
        payload.schedule,
        payload.budget,
        payload.checklist,
        report
      );
      const res = await generateStructuredJSON({
        agentId: "devils_advocate",
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        schema: DevilsAdvocateReviewSchema,
        agentLabel: "Devil's Advocate (Shiva)",
      });
      return NextResponse.json({ ...res, realityCheck: report });
    }

    if (payload.action === "workhorse_revise") {
      const { report } = runRealityCheck(
        payload.brief,
        payload.schedule,
        payload.budget,
        payload.checklist
      );
      const prompt = buildWorkhorseRevisePrompt(
        payload.brief,
        payload.schedule,
        payload.budget,
        payload.checklist,
        payload.review,
        report
      );
      const res = await generateStructuredJSON({
        agentId: "workhorse",
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        schema: WorkhorsePlanSchema,
        agentLabel: "Workhorse Revision (Vishnu)",
      });
      return NextResponse.json(res);
    }

    if (payload.action === "disruption_analyze") {
      const prompt = buildDisruptionPrompt(
        payload.brief,
        payload.schedule,
        payload.budget,
        payload.checklist,
        payload.instruction
      );
      const res = await generateStructuredJSON({
        agentId: "disruption",
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        schema: DisruptionProposalSchema,
        agentLabel: "TRIDEV Disruption Coordinator",
      });
      return NextResponse.json(res);
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
