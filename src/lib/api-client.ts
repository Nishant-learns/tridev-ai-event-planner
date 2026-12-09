/**
 * Typed client wrapper for the TRIDEV server-side agent orchestration API.
 */
export async function postAgentAction<T>(
  body: Record<string, unknown>,
  timeoutMs = 55000
): Promise<{
  data: T;
  provider: string;
  model: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      data?: T;
      provider?: string;
      model?: string;
    };
    if (!res.ok || !json.data) {
      throw new Error(json.error || `Server error (${res.status})`);
    }
    return {
      data: json.data,
      provider: json.provider || "openrouter",
      model: json.model || "unknown",
    };
  } finally {
    clearTimeout(timer);
  }
}
