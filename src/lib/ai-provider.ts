import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export interface ProviderResult<T> {
  data: T;
  provider: "gemini" | "openrouter";
  model: string;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callGeminiRaw(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      temperature: 0.25,
    },
  });
  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }
  return text;
}

async function callOpenRouterRaw(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://tridev-event-planner.vercel.app",
        "X-Title": "TRIDEV Event Command Center",
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`OpenRouter HTTP ${res.status}: ${errBody.slice(0, 220)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OpenRouter returned empty message content.");
    }
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateStructuredJSON<T>(opts: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  agentLabel: string;
}): Promise<ProviderResult<T>> {
  const preferred = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  const geminiKeys = [
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_BACKUP_KEY?.trim(),
  ].filter((k): k is string => Boolean(k));
  const geminiModels = Array.from(
    new Set([
      process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
    ])
  );

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const openRouterModels = Array.from(
    new Set([
      process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash-lite",
      "openai/gpt-4o-mini",
    ])
  );

  if (geminiKeys.length === 0 && !openRouterKey) {
    throw new Error(
      "AI credentials are not configured on the server. Set GEMINI_API_KEY (or OPENROUTER_API_KEY) in environment variables."
    );
  }

  const attempts: Array<{
    provider: "gemini" | "openrouter";
    model: string;
    run: () => Promise<string>;
  }> = [];

  if (preferred === "openrouter" && openRouterKey) {
    for (const model of openRouterModels) {
      attempts.push({
        provider: "openrouter",
        model,
        run: () =>
          callOpenRouterRaw(openRouterKey, model, opts.systemPrompt, opts.userPrompt),
      });
    }
  }

  for (const model of geminiModels) {
    for (const key of geminiKeys) {
      attempts.push({
        provider: "gemini",
        model,
        run: () => callGeminiRaw(key, model, opts.systemPrompt, opts.userPrompt),
      });
    }
  }

  if (preferred !== "openrouter" && openRouterKey) {
    for (const model of openRouterModels) {
      attempts.push({
        provider: "openrouter",
        model,
        run: () =>
          callOpenRouterRaw(openRouterKey, model, opts.systemPrompt, opts.userPrompt),
      });
    }
  }

  const errors: string[] = [];

  for (const attempt of attempts) {
    try {
      const raw = await attempt.run();
      const cleaned = extractJsonText(raw);
      const parsedJson = JSON.parse(cleaned);
      const validated = opts.schema.safeParse(parsedJson);
      if (validated.success) {
        return {
          data: validated.data,
          provider: attempt.provider,
          model: attempt.model,
        };
      }
      const issuesSummary = validated.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      errors.push(`${attempt.provider}(${attempt.model}) schema error: ${issuesSummary}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${attempt.provider}(${attempt.model}): ${msg}`);
    }
  }

  throw new Error(
    `${opts.agentLabel} failed across available providers. ${errors.join(" | ")}`
  );
}
