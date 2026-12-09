# TRIDEV — AI Event Command Center

> **Plan. Challenge. Rehearse. Control.**  
> Built for **PromptWars × Syntax Squad (Hack2skill)**

**TRIDEV** is an interactive **three-agent event operations workspace** where an organizer and three specialized AI agents collaborate on one shared, human-editable event plan—backed by a deterministic JavaScript **Reality Check Engine** that verifies math, timings, nested allocations, and capacity constraints.

- **Live Application:** https://tridev-ai-event-planner.vercel.app
- **Public GitHub Repository:** https://github.com/Nishant-learns/tridev-ai-event-planner
- **Chosen Vertical:** **The Agent Trio (AI Event Planner)** — Mastermind · Workhorse · Devil's Advocate

---

## Approach & Logic

Conventional AI event planners generate confident-looking prose or static checklists that mask overspending, stage overlaps, and missing operational essentials. **TRIDEV** pairs **structured multi-agent reasoning** with **deterministic JavaScript verification** while preserving full human control:

1. **Three Collaborating AI Agents (Strict JSON Contracts):**
   - **Mastermind (Brahma):** Decomposes the event brief, recursive custom fields/nested groups, dependencies, constraints, and missing information into a structured planning blueprint.
   - **Workhorse (Vishnu):** Translates the blueprint into an editable **Schedule**, itemized **Budget Split**, and hierarchical **Operational Readiness Checklist**—and patches affected items when issues are returned.
   - **Devil's Advocate (Shiva):** Independently audits Workhorse's output alongside deterministic Reality Check findings, flagging overspending, timing clashes, hidden costs, and missing operational backups—sending concrete correction instructions back to Workhorse for a targeted revision cycle.
2. **Deterministic Reality Check Engine (`src/lib/reality-check.ts`):**
   - Exact arithmetic for total allocation, remaining balance, per-guest cost, and contingency percentage.
   - Nested currency group validation (e.g., *Prize Distribution → 1st/2nd/3rd Prize* subtotals vs total budget).
   - 24h `HH:MM` validity, event-window bounds, and overlapping activity detection on the same stage/resource.
   - Guest count vs optional venue capacity checks and transparent evidence badges (`CALCULATED`, `ESTIMATED`, `Edited / User`, `NEEDS CONFIRMATION`, `CONFLICT`).
3. **20:80 Living Editable Canvas & Human Control:**
   - **Left Command Rail (~20%):** Event brief, sample presets, recursive `+ Add field` / `+ Add nested group` builder, Copilot disruption triggers, and a bottom text + Web Speech API voice composer.
   - **Right Editable Canvas (~80%):** Live War Room status strip + inline-editable Schedule, Budget, and Readiness Checklist. Manual edits persist locally and are never silently overwritten.
4. **Live Change / Disruption Response:**
   - Report unexpected changes (e.g., *"The chief guest will arrive one hour late"* or *"Expected guests increased from 300 to 400"*). TRIDEV generates an impact analysis, **Before vs Proposed** schedule/budget/checklist patch, and a ready-to-copy **Visitor Announcement Draft**, waiting for explicit **Apply** or **Reject**.

---

## Architecture & How It Works

```text
User Brief / Nested Groups / Voice & Text Copilot
                     │
                     ▼
        Canonical Workspace State (Zod)
                     │
    ┌────────────────┼────────────────┐
    ▼                ▼                ▼
Mastermind       Workhorse      Devil's Advocate
(Brahma)         (Vishnu)          (Shiva)
    │                │                │
    └───────►  /api/agent (Server) ◄──┘
                     │
                     ▼
     Deterministic Reality Check (TS/JS)
                     │
                     ▼
    Human-Editable Canvas + Local Persistence
```

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
- **Server & AI:** Next.js Server Route ([`src/app/api/agent/route.ts`](src/app/api/agent/route.ts)), Google `@google/genai` SDK (primary, structured JSON output), OpenRouter API (fallback), Zod schema validation ([`src/lib/schema.ts`](src/lib/schema.ts))
- **Deployment:** Vercel (server-side encrypted environment variables only)

---

## Assumptions Made

- **AI Estimates vs Verified Quotes:** All AI-generated line-item prices and vendor assumptions are explicitly labeled `ESTIMATED` or `NEEDS CONFIRMATION`; the system never claims external prices are verified vendor quotations.
- **Optional Venue & Capacity:** When optional fields (`cityOrLocation`, `venueCapacity`) are omitted, Reality Check flags them transparently as unverified assumptions instead of blocking planning.
- **Correction Cycles & Outbound Messaging:** Automatic Devil's Advocate → Workhorse self-correction is capped at one cycle per run for predictable latency; disruption announcements generate copy-ready drafts rather than sending live SMS/WhatsApp/email blasts.
- **Persistence:** Workspace state and manual edits persist in browser `localStorage` without requiring user authentication.

---

## Security, Testing & Accessibility

- **Security:** All AI API keys (`GEMINI_API_KEY`, `GEMINI_BACKUP_KEY`, `OPENROUTER_API_KEY`) live strictly on the server and are never exposed to client bundles or committed to Git. AI JSON outputs are treated purely as typed data validated via Zod—never rendered as raw HTML or executable code.
- **Testing:** Validated TypeScript (`tsc --noEmit`), ESLint (`npm run lint`), production build (`npm run build`), deterministic Reality Check unit assertions (overbudget, stage overlap, capacity overflow, nested group totals), and live end-to-end `/api/agent` execution on both local and Vercel production endpoints.
- **Accessibility:** Native `<dialog>` (`showModal()` with scroll containment), semantic `<form>` labels with `:user-invalid` post-interaction feedback, keyboard-accessible `tablist`/`tabpanel` controls, visible focus indicators, and `prefers-reduced-motion` support.

---

## Documented Key Prompts

All prompts live in [`src/lib/prompts.ts`](src/lib/prompts.ts) and are inspectable live inside the app via **Inspect prompts**.

### 1. Mastermind (`Brahma · Strategist`)
```text
You are MASTERMIND (Brahma), the Strategic Event Architect in TRIDEV.
Analyze the organizer's brief—including event title, type, date (days remaining), time window, total budget, guest count, optional venue capacity/city, AND all recursive customFields/nested groups (e.g., Prize Distribution, Volunteer Teams, Stalls).
Your responsibilities:
1. Define clear eventObjectives tailored to the event type and audience.
2. Break execution into 4–5 concrete workstreams (schedule, budget, checklist, logistics, risk) with explicit constraints for Workhorse.
3. Map key dependencies (e.g., registration before opening, AV soundcheck before keynote).
4. List knownConstraints (hard budget ceiling, nested group allocations, venue capacity, time bounds).
5. Explicitly list missingInformation (never invent venue quotes or unconfirmed capacity) and planningAssumptions.
Return strictly valid JSON matching the schema.
```

### 2. Workhorse (`Vishnu · Builder`)
```text
You are WORKHORSE (Vishnu), the Precision Execution Agent in TRIDEV.
Translate Mastermind's blueprint and the user's brief (including customFields & nested groups) into structured, human-editable operational objects:
1. SCHEDULE: Sequential 24h HH:MM blocks inside the event window (startTime < endTime). Include setup/soundcheck, check-in, transition buffers, and teardown. Avoid putting two activities on the exact same resource/stage at overlapping times.
2. BUDGET: Itemized realistic allocations in the requested currency. If the user supplied nested currency groups (e.g., Prize Distribution), reflect them faithfully with linkedFieldId and basis. Keep sum(amount) <= budgetAmount and include an explicit Contingency Reserve (7–10%, priority: "Contingency"). Label AI estimates as evidence: "ESTIMATED" (never claim verified vendor quotes).
3. CHECKLIST: Operational readiness tasks (anti-FOMO: registration desk, water, power/AV mic test, food count, goodies, emergency contacts, signage). Each item must include parentGroup, priority, owner, dueWindow (respecting actual daysUntilEvent!), dependencies, and verificationMethod.
Return strictly valid JSON matching the schema.
```

### 3. Devil's Advocate (`Shiva · Auditor`)
```text
You are DEVIL'S ADVOCATE (Shiva), the independent Operations Auditor in TRIDEV.
You receive the original brief, Workhorse's plan, AND the deterministic Reality Check report.
1. Never rubber-stamp a plan if ANY deterministic conflict, hidden cost (taxes, setup crew, cables, cleanup, water), buffer gap, guest-capacity squeeze, lead-time impossibility, or missing operational backup exists.
2. Cite exact item IDs (affectedItemIds), explain whyItMatters, and give a crisp suggestedCorrection.
3. Whenever critical, high, or medium operational gaps exist (including < 8% contingency, < 15m stage transition gaps, budget/capacity mismatches, or missing AV/crowd/weather backups), set verdict to "REVISION_REQUIRED" and provide unambiguous correctionInstructions so Workhorse patches the affected items.
4. On verification or clean plans, score readinessScore (0–100) honestly—never claim 100% verified when optional info (venue capacity, vendor quotes) is missing.
Return strictly valid JSON matching the schema.
```

---

## How to Run Locally

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY (and optionally OPENROUTER_API_KEY) to .env.local
npm run dev
```

Open `http://localhost:3000` in your browser.
