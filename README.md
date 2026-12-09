# TRIDEV — AI Event Command Center

[![CI Status](https://github.com/Nishant-learns/tridev-ai-event-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/Nishant-learns/tridev-ai-event-planner/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-0B0D11?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square)
![Tests](https://img.shields.io/badge/Unit_Tests-20_Passing-15803D?style=flat-square)
![WCAG](https://img.shields.io/badge/Accessibility-WCAG_2.1_AA-0F766E?style=flat-square)

- **Live Deployed Portal:** https://tridev-ai-event-planner.vercel.app
- **Public GitHub Repository:** https://github.com/Nishant-learns/tridev-ai-event-planner
- **Chosen Vertical:** **The Agent Trio (AI Event Planner)** — *Mastermind · Workhorse · Devil's Advocate*

> **TRIDEV** (*"Plan. Challenge. Rehearse. Control."*) is a three-agent event operations workspace built for **PromptWars × Syntax Squad (Hack2skill)**. Instead of generating static chat plans that mask overspending or stage overlaps, TRIDEV combines **three collaborating AI agents** with a deterministic **Reality Check Engine** inside a human-editable 20:80 command canvas.

---

## Executive Summary & Multi-Tiered Execution Architecture

1. **Tier 1 — Deterministic Reality Check Engine ([`reality-check.ts`](src/lib/reality-check.ts)):**
   - Executes exact arithmetic in TypeScript/JavaScript for total budget allocation, remaining balance, per-guest cost, contingency percentage, and recursive nested-group subtotals (e.g., *Prize Distribution → 1st/2nd/3rd Prize*).
   - Validates 24-hour `HH:MM` slots, event-window bounds, same-resource/stage time overlaps, venue capacity overflow, and missing operational context—tagging rows transparently as `CALCULATED`, `ESTIMATED`, `USER_PROVIDED`, `NEEDS_CONFIRMATION`, or `CONFLICT`.
2. **Tier 2 — 6-Key Dual-Provider AI Router ([`ai-provider.ts`](src/lib/ai-provider.ts)) & [Prompts](PROMPTS.md):**
   - Each agent role supports dedicated credentials (`MASTERMIND_*`, `WORKHORSE_*`, `DEVILS_ADVOCATE_*`, plus shared fallbacks).
   - **OpenRouter** (`google/gemini-2.5-flash-lite` → `openai/gpt-4o-mini` → `google/gemma-4-26b-a4b-it:free`, `max_tokens: 3000`) acts first, with seamless fallback to **Google Gemini** (`@google/genai`, `gemini-3.1-flash-lite` → `gemini-flash-latest` → `gemini-3-flash-preview`), all validated against strict Zod contracts ([`schema.ts`](src/lib/schema.ts)).
   - Includes a deterministic brief-hash response cache ([`verified-cache.ts`](src/lib/verified-cache.ts)) seeded with a real verified run so unchanged inputs save API rate limits & tokens while edited briefs or **Force live AI** execute fresh agent calls.
3. **Tier 3 — Human Sovereignty & Live Disruption Response ([`page.tsx`](src/app/page.tsx)):**
   - Organizers can inline-edit any Schedule row, Budget line, or Readiness Checklist item directly (`manuallyEdited: true` is preserved across revisions).
   - Natural-language or Web Speech voice disruptions (*"The chief guest will arrive one hour late"*, *"Guests increased 300 → 400"*) generate a **Before vs Proposed** patch + copy-ready visitor announcement requiring explicit **Apply** or **Reject**.

---

## How the System Works

```mermaid
sequenceDiagram
    autonumber
    actor Organizer as Organizer (UI / Voice)
    participant Rail as Left Command Rail (20%)
    participant Canvas as Editable Canvas (80%)
    participant API as /api/agent (OpenRouter -> Gemini)
    participant RC as Reality Check (TS/JS)

    Organizer->>Rail: Enter Brief + Nested Groups (e.g. Prize Distribution)
    Rail->>API: 1. mastermind_plan (Brahma)
    API-->>Canvas: Workstreams, Dependencies & Missing Info
    Rail->>API: 2. workhorse_execute (Vishnu v1)
    API-->>RC: Draft Schedule, Budget Split & Readiness Checklist
    RC-->>API: 3. devils_advocate_review (Shiva) + Deterministic Findings
    alt Revision Required / Critical Conflict
        API-->>Canvas: Flagged issues sent back
        Rail->>API: 4. workhorse_revise (Vishnu v2)
        API-->>RC: Re-validate patched plan
    end
    RC-->>Canvas: Render Editable Tables + Honest Conflict/Confirmation Badges
    Organizer->>Canvas: Edit cells manually or report live disruption -> Apply/Reject
```

---

## Clean Engineering & System Architecture

```mermaid
flowchart TD
    Page["App Root (page.tsx + ErrorBoundary)"] --> Hook["useTridevWorkspace (State, Persistence & Orchestration)"]
    Hook --> Rail["LeftCommandRail + CopilotPanel + CustomFieldsBuilder"]
    Hook --> Canvas["EditableCanvas (CanvasHeader + CanvasToolbar)"]
    Canvas --> Nodes["AgentCollaborationNode · OverviewAndRealityRow · ScheduleNode · BudgetNode · ChecklistAndAuditRow"]
    Canvas --> Audit["RealityCheckPanel + PromptInspectorDialog"]
    Hook --> Cache["verified-cache.ts (Brief-Hash Cache)"]
    Hook --> RC["reality-check.ts (Math, Overlaps, Capacity, Nested Totals)"]
    Hook --> AgentAPI["/api/agent (security.ts + schema.ts + prompts.ts)"]
    AgentAPI --> Router["ai-provider.ts (OpenRouter Primary -> Gemini Fallback)"]
    HealthAPI["/api/health"] --> Env["Server Env Readiness"]
```

| Engineering Principle | Implementation in TRIDEV | Location |
|---|---|---|
| **Separation of State & UI** | Custom hook manages canonical workspace state, `localStorage` persistence, and sequential agent calls cleanly outside JSX components. | [`useTridevWorkspace.ts`](src/hooks/useTridevWorkspace.ts), [`api-client.ts`](src/lib/api-client.ts) |
| **Canonical Typed Contracts** | Single Zod-validated workspace schema connecting recursive custom fields, all 3 agents, Reality Check, and disruption patches. | [`schema.ts`](src/lib/schema.ts) |
| **Deterministic Validation Core** | Budget totals, per-guest costs, nested group sums, same-resource overlaps, and capacity checks run purely in unit-tested TypeScript. | [`reality-check.ts`](src/lib/reality-check.ts) |
| **Provider Abstraction & Resilience** | 6-key per-agent lookup with OpenRouter primary, Gemini fallback, JSON extraction, and Zod validation. | [`ai-provider.ts`](src/lib/ai-provider.ts) |
| **Modular Bento Canvas & Guardrails** | Single-purpose Stitch nodes, runtime `ErrorBoundary`, and accessible 404 recovery. | [`EditableCanvas.tsx`](src/components/EditableCanvas.tsx), [`ErrorBoundary.tsx`](src/components/ErrorBoundary.tsx) |

---

## Security, Privacy & Verified Data Boundaries

- **Server-Side Input Hardening ([`security.ts`](src/lib/security.ts), [`/api/agent`](src/app/api/agent/route.ts)):** Enforces JSON parsing, control-character sanitization (`sanitizeDeepStrings`), bounded instruction lengths (`2000` chars), and a `200 KB` payload cap (`HTTP 413`).
- **Defense-in-Depth HTTP Headers ([`next.config.ts`](next.config.ts)):** Sets `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Key Isolation:** All 6 per-agent API keys (`MASTERMIND_*`, `WORKHORSE_*`, `DEVILS_ADVOCATE_*`) and fallbacks stay strictly in server environment variables—never bundled into client JavaScript or committed to Git.
- **Data Integrity:** AI-generated numbers are labeled `ESTIMATED` or `NEEDS_CONFIRMATION` and distinguished visually from deterministic `CALCULATED` totals and `USER_PROVIDED` manual edits.

---

## Accessibility & Inclusive Design (WCAG 2.1 AA)

| WCAG Principle | Implementation in TRIDEV |
|---|---|
| **Perceivable** | High-contrast Stitch dark command surfaces (`#0B0B0D` canvas, `#1E1F22` nodes, crisp ≥ 4.5:1 text), `tabular-nums` alignment, non-color icon + text status badges ([`EvidenceBadge.tsx`](src/components/EvidenceBadge.tsx)), and `aria-live="polite"` status updates. |
| **Operable** | Skip-to-workspace link, native `<dialog>` (`showModal()` + scroll containment), `:focus-visible` keyboard outlines, `aria-pressed` toolbar buttons, Web Speech API voice composer ([`speech.ts`](src/lib/speech.ts)), and `prefers-reduced-motion` support. |
| **Understandable** | Visible `<label>` elements with `:user-invalid` post-interaction feedback, plain audit explanations (*Observation / Why it matters / Action*), and explicit Apply/Reject gates before AI patches alter user edits. |
| **Robust** | Semantic HTML5 landmarks (`<aside>`, `<main>`, `<table aria-label>`, `scope="col"`, `role="tablist"`/`role="tabpanel"`), runtime [`ErrorBoundary.tsx`](src/components/ErrorBoundary.tsx), and accessible [`not-found.tsx`](src/app/not-found.tsx). |

---

## Testing, CI/CD & Quality Assurance

- **20 Automated Unit, Security & API Contract Tests ([`tests/core.test.ts`](tests/core.test.ts), [`tests/security.test.ts`](tests/security.test.ts), [`tests/api.test.ts`](tests/api.test.ts)):** Covers budget overrun detection, contingency warnings, same-resource vs multi-room schedule overlaps, inverted/out-of-window time checks, capacity overflow, nested currency group sums, manual edit preservation, Zod schema validation, cache key determinism, control-char sanitization, 200 KB payload limits, AI JSON extraction, missing-credential failure, and all 5 prompt contracts.
- **ESLint + TypeScript:** `npx tsc --noEmit` and `npm run lint` pass with zero errors.
- **Continuous Integration ([`ci.yml`](.github/workflows/ci.yml)):** Runs `npm ci`, `npm run lint`, `npm test`, and `npm run build` automatically on every push to `main`.

---

## Assumptions Made

- **AI Estimates vs Vendor Quotes:** AI-generated unit costs are planning approximations (`ESTIMATED`) rather than live vendor quotes.
- **Missing Optional Context:** When optional fields (`cityOrLocation`, `venueCapacity`) are omitted, Reality Check reports them transparently as `NEEDS_CONFIRMATION`.
- **Single Self-Correction Cycle & Draft Broadcasts:** Automated Devil's Advocate → Workhorse revision runs once per execution for predictable latency; disruption announcements generate copy-ready drafts rather than dispatching external SMS/email.
- **Local Persistence:** Organizer state and response cache persist in browser `localStorage` without requiring login.

---

## Documented Key Prompts

Full prompt implementations and schemas live in [`src/lib/prompts.ts`](src/lib/prompts.ts), [`PROMPTS.md`](PROMPTS.md), and inside the live app via **Inspect prompts**.

- **Mastermind (Brahma):** Decomposes `EventBrief` + recursive `customFields` + `daysUntilEvent` into `eventObjectives`, `workstreams`, `dependencies`, `knownConstraints`, `missingInformation`, and `planningAssumptions`.
- **Workhorse (Vishnu):** Produces sequential 24h `HH:MM` `schedule[]`, `budget[]` respecting nested groups and 7–10% contingency, and hierarchical `checklist[]` with `verificationMethod`.
- **Devil's Advocate (Shiva):** Cross-checks Workhorse against deterministic Reality Check findings, returning `REVISION_REQUIRED` with `affectedItemIds[]` and `correctionInstructions[]` whenever critical/high/medium gaps appear.

---

## How to Run Locally

```bash
npm install
cp .env.example .env.local
# Add OpenRouter and/or Gemini API keys in .env.local
npm test
npm run dev
```

Open `http://localhost:3000` (and check server readiness at `GET /api/health`).
