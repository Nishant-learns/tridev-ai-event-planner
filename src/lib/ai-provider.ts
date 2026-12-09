import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export type AgentRoleId =
  | "mastermind"
  | "workhorse"
  | "devils_advocate"
  | "disruption";

export interface ProviderResult<T> {
  data: T;
  provider: "gemini" | "openrouter";
  model: string;
}

/**
 * Extracts a JSON object substring from fenced or prose-wrapped LLM responses.
 */
export function extractJsonText(raw: string): string {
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
    const isFreeGemma = model.includes("gemma") && model.endsWith(":free");
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://tridev-ai-event-planner.vercel.app",
        "X-Title": "TRIDEV Event Command Center",
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        max_tokens: 3000,
        ...(isFreeGemma ? {} : { response_format: { type: "json_object" } }),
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

function getAgentKeys(agentId: AgentRoleId): {
  openRouterKeys: string[];
  geminiKeys: string[];
} {
  const envPrefix =
    agentId === "mastermind"
      ? "MASTERMIND"
      : agentId === "workhorse"
        ? "WORKHORSE"
        : agentId === "devils_advocate"
          ? "DEVILS_ADVOCATE"
          : "DISRUPTION";

  const openRouterKeys = Array.from(
    new Set(
      [
        process.env[`${envPrefix}_OPENROUTER_API_KEY`]?.trim(),
        process.env.OPENROUTER_API_KEY?.trim(),
        agentId === "disruption" ? process.env.MASTERMIND_OPENROUTER_API_KEY?.trim() : undefined,
        agentId === "disruption" ? process.env.WORKHORSE_OPENROUTER_API_KEY?.trim() : undefined,
      ].filter((k): k is string => Boolean(k))
    )
  );

  const geminiKeys = Array.from(
    new Set(
      [
        process.env[`${envPrefix}_GEMINI_API_KEY`]?.trim(),
        process.env.GEMINI_API_KEY?.trim(),
        process.env.GEMINI_BACKUP_KEY?.trim(),
        agentId === "disruption" ? process.env.MASTERMIND_GEMINI_API_KEY?.trim() : undefined,
        agentId === "disruption" ? process.env.WORKHORSE_GEMINI_API_KEY?.trim() : undefined,
      ].filter((k): k is string => Boolean(k))
    )
  );

  return { openRouterKeys, geminiKeys };
}

export async function generateStructuredJSON<T>(opts: {
  agentId: AgentRoleId;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  agentLabel: string;
}): Promise<ProviderResult<T>> {
  // OpenRouter acts first by default, with Gemini seamless fallback
  const preferred = (process.env.AI_PROVIDER || "openrouter").toLowerCase();
  const { openRouterKeys, geminiKeys } = getAgentKeys(opts.agentId);

  const geminiModels = Array.from(
    new Set([
      process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
      "gemini-flash-latest",
      "gemini-3-flash-preview",
    ])
  );

  const openRouterModels = Array.from(
    new Set([
      process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash-lite",
      "openai/gpt-4o-mini",
      "google/gemma-4-26b-a4b-it:free",
    ])
  );

  if (geminiKeys.length === 0 && openRouterKeys.length === 0) {
    throw new Error(
      "AI credentials are not configured on the server. Set OPENROUTER_API_KEY or GEMINI_API_KEY in environment variables."
    );
  }

  const openRouterAttempts = openRouterKeys.flatMap((key) =>
    openRouterModels.map((model) => ({
      provider: "openrouter" as const,
      model,
      run: () =>
        callOpenRouterRaw(key, model, opts.systemPrompt, opts.userPrompt),
    }))
  );

  const geminiAttempts = geminiKeys.flatMap((key) =>
    geminiModels.map((model) => ({
      provider: "gemini" as const,
      model,
      run: () => callGeminiRaw(key, model, opts.systemPrompt, opts.userPrompt),
    }))
  );

  const attempts =
    preferred === "gemini"
      ? [...geminiAttempts, ...openRouterAttempts]
      : [...openRouterAttempts, ...geminiAttempts];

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
      errors.push(
        `${attempt.provider}(${attempt.model}) schema error: ${issuesSummary}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${attempt.provider}(${attempt.model}): ${msg}`);
    }
  }

  throw new Error(
    `${opts.agentLabel} failed across available providers. ${errors.join(" | ")}`
  );
}
