import { formatMoney } from "./reality-check.ts";
import type { EventWorkspaceState } from "./schema.ts";

/**
 * Serializes the current TRIDEV event workspace into a clean Markdown report
 * and triggers a client-side file download.
 */
export function exportWorkspaceMarkdown(state: EventWorkspaceState): void {
  const { brief, schedule, budget, checklist } = state;
  const lines = [
    `# ${brief.eventTitle} (${brief.eventType})`,
    `- **Date:** ${brief.date} (${brief.startTime}–${brief.endTime})`,
    `- **Guests:** ${brief.expectedGuests}`,
    `- **Budget:** ${formatMoney(brief.budgetAmount, brief.currency)}`,
    "",
    "## Schedule",
    ...schedule.map(
      (s) =>
        `- **${s.startTime}–${s.endTime}** ${s.title} (${s.resource} · ${s.owner})`
    ),
    "",
    "## Budget Split",
    ...budget.map(
      (b) =>
        `- **${b.category} — ${b.item}**: ${formatMoney(b.amount, brief.currency)} [${b.evidence}]`
    ),
    "",
    "## Operational Readiness Checklist",
    ...checklist.map(
      (c) =>
        `- [${c.status}] (${c.priority}) ${c.task} — Owner: ${c.owner} · Verify: ${c.verificationMethod}`
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${brief.eventTitle.toLowerCase().replace(/\s+/g, "-")}-tridev.md`;
  a.click();
  URL.revokeObjectURL(url);
}
