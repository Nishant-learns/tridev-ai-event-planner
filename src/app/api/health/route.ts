import { NextResponse } from "next/server";

export async function GET() {
  const openrouterKeys = [
    process.env.MASTERMIND_OPENROUTER_API_KEY,
    process.env.WORKHORSE_OPENROUTER_API_KEY,
    process.env.DEVILS_ADVOCATE_OPENROUTER_API_KEY,
    process.env.OPENROUTER_API_KEY,
  ].filter((v) => Boolean(v?.trim())).length;

  const geminiKeys = [
    process.env.MASTERMIND_GEMINI_API_KEY,
    process.env.WORKHORSE_GEMINI_API_KEY,
    process.env.DEVILS_ADVOCATE_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_BACKUP_KEY,
  ].filter((v) => Boolean(v?.trim())).length;

  return NextResponse.json({
    status: "ok",
    service: "tridev-ai-event-planner",
    primaryProvider: (process.env.AI_PROVIDER || "openrouter").toLowerCase(),
    openrouterConfigured: openrouterKeys > 0,
    geminiConfigured: geminiKeys > 0,
    configuredAgentKeySlots: {
      openrouter: openrouterKeys,
      gemini: geminiKeys,
    },
    timestamp: new Date().toISOString(),
  });
}
