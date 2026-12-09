import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkPayloadByteLimit,
  MAX_INSTRUCTION_LENGTH,
  MAX_PAYLOAD_BYTES,
  sanitizeDeepStrings,
  sanitizeText,
} from "../src/lib/security.ts";
import { EventBriefSchema } from "../src/lib/schema.ts";
import { BRIEF_PRESETS } from "../src/lib/presets.ts";

describe("Security Hardening & Input Validation", () => {
  it("strips control characters and enforces bounded string lengths", () => {
    const dirty = "  Hello\u0000\u0007 World\u001F  ";
    assert.equal(sanitizeText(dirty, 50), "Hello World");
    assert.equal(sanitizeText("abcdefgh", 4), "abcd");
  });

  it("deep-sanitizes nested custom fields without mutating numeric or boolean types", () => {
    const sanitized = sanitizeDeepStrings(
      {
        title: "Fest\u0000",
        count: 300,
        active: true,
        children: [{ label: "First\u0007 Prize", value: 12000 }],
      },
      MAX_INSTRUCTION_LENGTH
    );

    assert.equal(sanitized.title, "Fest");
    assert.equal(sanitized.count, 300);
    assert.equal(sanitized.active, true);
    assert.equal(sanitized.children[0].label, "First Prize");
  });

  it("enforces the 200 KB request payload limit", () => {
    const small = JSON.stringify({ ok: true });
    const huge = "x".repeat(MAX_PAYLOAD_BYTES + 100);
    assert.equal(checkPayloadByteLimit(small), true);
    assert.equal(checkPayloadByteLimit(huge), false);
  });

  it("rejects invalid event briefs with negative budget or zero guests", () => {
    const invalidBudget = { ...BRIEF_PRESETS[0].brief, budgetAmount: -500 };
    const zeroGuests = { ...BRIEF_PRESETS[0].brief, expectedGuests: 0 };
    assert.equal(EventBriefSchema.safeParse(invalidBudget).success, false);
    assert.equal(EventBriefSchema.safeParse(zeroGuests).success, false);
  });
});
