import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractJsonText, generateStructuredJSON } from "../src/lib/ai-provider.ts";
import { exportWorkspaceMarkdown } from "../src/lib/export-markdown.ts";
import { BRIEF_PRESETS } from "../src/lib/presets.ts";
import {
  buildDevilsAdvocatePrompt,
  buildDisruptionPrompt,
  buildMastermindPrompt,
  buildWorkhorseExecutePrompt,
  buildWorkhorseRevisePrompt,
} from "../src/lib/prompts.ts";
import { runRealityCheck } from "../src/lib/reality-check.ts";
import { MastermindBlueprintSchema } from "../src/lib/schema.ts";
import { PRELOADED_VERIFIED_RUN } from "../src/lib/verified-cache.ts";

describe("AI Provider JSON Extraction & Error Handling", () => {
  it("extracts JSON cleanly from markdown code fences and surrounding prose", () => {
    const fenced = "Here is the plan:\n```json\n{\"ok\": true, \"count\": 3}\n```\nDone.";
    assert.deepEqual(JSON.parse(extractJsonText(fenced)), { ok: true, count: 3 });

    const prose = "Result => {\"items\": [1, 2]} <= end";
    assert.deepEqual(JSON.parse(extractJsonText(prose)), { items: [1, 2] });
  });

  it("fails loudly with a clear configuration error when no server API keys exist", async () => {
    const saved = { ...process.env };
    for (const k of Object.keys(process.env)) {
      if (k.includes("GEMINI_API_KEY") || k.includes("OPENROUTER_API_KEY") || k.includes("GEMINI_BACKUP_KEY")) {
        delete process.env[k];
      }
    }
    try {
      await assert.rejects(
        () =>
          generateStructuredJSON({
            agentId: "mastermind",
            systemPrompt: "test",
            userPrompt: "test",
            schema: MastermindBlueprintSchema,
            agentLabel: "Mastermind",
          }),
        /AI credentials are not configured/
      );
    } finally {
      process.env = saved;
    }
  });
});

describe("Agent Prompt Builders & Contracts", () => {
  it("embeds schemas and domain constraints across all five prompt builders", () => {
    const brief = BRIEF_PRESETS[0].brief;
    const plan = PRELOADED_VERIFIED_RUN.finalPlan;
    const { report } = runRealityCheck(brief, plan.schedule, plan.budget, plan.checklist);

    const mm = buildMastermindPrompt(brief);
    assert.match(mm.system, /REQUIRED JSON SCHEMA/);
    assert.match(mm.user, /Prize Distribution/);

    const wh = buildWorkhorseExecutePrompt(brief, PRELOADED_VERIFIED_RUN.mastermind);
    assert.match(wh.system, /REQUIRED JSON SCHEMA/);
    assert.match(wh.user, /MASTERMIND BLUEPRINT/);

    const da = buildDevilsAdvocatePrompt(brief, plan.schedule, plan.budget, plan.checklist, report);
    assert.match(da.system, /REVISION_REQUIRED/);
    assert.match(da.user, /DETERMINISTIC REALITY CHECK/);

    const rev = buildWorkhorseRevisePrompt(
      brief,
      plan.schedule,
      plan.budget,
      plan.checklist,
      PRELOADED_VERIFIED_RUN.devilsAdvocate,
      report
    );
    assert.match(rev.system, /manuallyEdited: true/);

    const dis = buildDisruptionPrompt(
      brief,
      plan.schedule,
      plan.budget,
      plan.checklist,
      "Chief guest 1 hour late"
    );
    assert.match(dis.system, /visitorAnnouncementDraft/);
    assert.match(dis.user, /Chief guest 1 hour late/);
    assert.equal(typeof exportWorkspaceMarkdown, "function");
  });
});
