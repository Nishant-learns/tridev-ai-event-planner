"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { PROMPT_SPECS } from "@/lib/prompts";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function PromptInspectorDialog({ open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="prompt-inspector-title"
      className="m-auto w-[min(92vw,880px)] max-h-[86vh] rounded-xl border border-white/15 bg-[#12151c] p-0 text-zinc-100 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <h1 id="prompt-inspector-title" className="text-base font-semibold">
            TRIDEV Agent Prompts &amp; JSON Contracts
          </h1>
          <p className="text-xs text-zinc-400">
            Separate system instructions and Zod-validated schemas powering Mastermind, Workhorse, and Devil&apos;s Advocate.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close prompt inspector"
          className="rounded-lg border border-white/10 p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
        {PROMPT_SPECS.map((spec) => (
          <section
            key={spec.agent}
            className="rounded-xl border border-white/10 bg-[#0d1016] p-4"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {spec.agent}
                </span>
                <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300">
                  {spec.tridevName}
                </span>
              </div>
              <span className="text-xs text-zinc-400">{spec.role}</span>
            </div>

            <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-white/8 bg-black/40 p-3 font-mono text-[11.5px] leading-relaxed text-zinc-200">
              {spec.systemPrompt}
            </pre>

            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium text-teal-300 hover:underline">
                View JSON output contract
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-white/8 bg-black/50 p-3 font-mono text-[11px] text-sky-200">
                {spec.outputContract}
              </pre>
            </details>
          </section>
        ))}
      </div>
    </dialog>
  );
}
