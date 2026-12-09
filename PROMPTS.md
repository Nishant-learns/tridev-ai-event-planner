# TRIDEV — Prompt Engineering & Multi-Agent Guardrails

TRIDEV separates **deterministic financial/schedule verification** (`src/lib/reality-check.ts`) from **structured AI reasoning** (`src/lib/prompts.ts` + `src/lib/ai-provider.ts`).

## Dual-Provider 6-Key Architecture

Each agent role has dedicated credentials (`MASTERMIND_*`, `WORKHORSE_*`, `DEVILS_ADVOCATE_*`) with shared fallback support:
1. **Primary:** **OpenRouter** (`AI_PROVIDER=openrouter`, `max_tokens: 3000`, `google/gemini-2.5-flash-lite` → `openai/gpt-4o-mini` → `google/gemma-4-26b-a4b-it:free`)
2. **Seamless Fallback:** **Google Gemini** (`@google/genai` SDK, `gemini-3.1-flash-lite` → `gemini-flash-latest` → `gemini-3-flash-preview`)

## Agent Role Contracts

- **`mastermind_plan` (Brahma · Strategist):** Reads the canonical `EventBrief` (including recursive `customFields` and `daysUntilEvent`), outputs objectives, workstreams, dependencies, known constraints, missing information, and assumptions.
- **`workhorse_execute` (Vishnu · Builder):** Translates Mastermind's blueprint into editable `schedule[]`, `budget[]`, and hierarchical `checklist[]` with verification methods and `ESTIMATED` / `NEEDS_CONFIRMATION` labels.
- **`devils_advocate_review` (Shiva · Auditor):** Receives Workhorse output **plus** the deterministic `RealityCheckReport` and cites `affectedItemIds[]`, `whyItMatters`, and `correctionInstructions[]`—returning `REVISION_REQUIRED` when operational or mathematical gaps exist.
- **`workhorse_revise` (Vishnu · Patch):** Applies targeted fixes for flagged items while preserving `manuallyEdited: true` organizer entries and documenting changes in `revisionNotes[]`.
- **`disruption_analyze` (Live Change Coordinator):** Evaluates natural-language or voice-dictated disruptions (e.g., *"Chief guest 1 hour late"*, *"Guests 300 → 400"*) and returns a **Before vs Proposed** patch plus a copy-ready visitor announcement requiring explicit user approval.
