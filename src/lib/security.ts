const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export const MAX_PAYLOAD_BYTES = 200 * 1024; // 200 KB
export const MAX_INSTRUCTION_LENGTH = 2000;

export function sanitizeText(value: string, maxLength = 500): string {
  return value.replace(CONTROL_CHARS_RE, "").trim().slice(0, maxLength);
}

export function sanitizeDeepStrings<T>(input: T, maxStringLen = 1000): T {
  if (typeof input === "string") {
    return sanitizeText(input, maxStringLen) as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeDeepStrings(item, maxStringLen)) as T;
  }
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = sanitizeDeepStrings(v, maxStringLen);
    }
    return out as T;
  }
  return input;
}

export function checkPayloadByteLimit(rawText: string): boolean {
  return Buffer.byteLength(rawText, "utf8") <= MAX_PAYLOAD_BYTES;
}
