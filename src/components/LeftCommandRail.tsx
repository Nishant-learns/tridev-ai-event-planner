"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  PanelLeftClose,
  Play,
  Send,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from "lucide-react";
import { BRIEF_PRESETS, EVENT_TYPE_OPTIONS } from "@/lib/presets";
import type { EventBrief } from "@/lib/schema";
import { CustomFieldsBuilder } from "./CustomFieldsBuilder";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface Props {
  brief: EventBrief;
  onBriefChange: (next: EventBrief) => void;
  onDeployTrio: () => void;
  onSubmitInstruction: (text: string) => void;
  isRunning: boolean;
  hasPlan: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  forceLive: boolean;
  onToggleForceLive: (next: boolean) => void;
  hasCacheHit: boolean;
}

const QUICK_DISRUPTIONS = [
  "The chief guest will arrive one hour late.",
  "Expected guests increased from 300 to 400.",
  "Allocate ₹10,000 for prizes.",
  "Cut total budget by 20% and trim non-essentials.",
];

export function LeftCommandRail({
  brief,
  onBriefChange,
  onDeployTrio,
  onSubmitInstruction,
  isRunning,
  hasPlan,
  collapsed,
  onToggleCollapse,
  forceLive,
  onToggleForceLive,
  hasCacheHit,
}: Props) {
  const [mode, setMode] = useState<"brief" | "copilot">("brief");
  const [showOptional, setShowOptional] = useState(false);
  const [composerText, setComposerText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  const toggleVoice = () => {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote("Voice dictation is unavailable in this browser. Type your instruction below.");
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "en-IN";
      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript ?? "";
        }
        setComposerText(transcript.trim());
        setVoiceNote("Voice captured — review and edit before sending.");
      };
      rec.onerror = (event) => {
        setVoiceNote(`Mic error (${event.error}). You can type directly.`);
        setIsRecording(false);
      };
      rec.onend = () => {
        setIsRecording(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
      setVoiceNote("Listening… speak your event update or constraint.");
    } catch {
      setVoiceNote("Could not access microphone. Please check browser permissions.");
      setIsRecording(false);
    }
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed || isRunning) return;
    if (!hasPlan) {
      onBriefChange({
        ...brief,
        specialConstraints: brief.specialConstraints
          ? `${brief.specialConstraints}; ${trimmed}`
          : trimmed,
      });
      setComposerText("");
      setVoiceNote("Added note to Event Brief. Click Deploy TRIDEV to generate.");
      return;
    }
    onSubmitInstruction(trimmed);
    setComposerText("");
    setVoiceNote(null);
  };

  if (collapsed) return null;

  return (
    <aside
      aria-label="Event brief and AI command rail"
      className="glass-rail flex h-full w-full flex-col border-b lg:w-[340px] lg:min-w-[310px] lg:max-w-[360px] lg:border-r lg:border-b-0"
    >
      {/* Rail Top Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-400/30 bg-teal-500/15 text-teal-300">
            <Sparkles className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight text-white">
              TRIDEV
            </span>
            <p className="text-[11px] text-zinc-400">
              Plan · Challenge · Control
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          className="hidden rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 lg:inline-flex"
        >
          <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Mode Switcher: Brief vs Copilot */}
      <div className="grid grid-cols-2 gap-1 border-b border-white/10 p-2">
        <button
          type="button"
          onClick={() => setMode("brief")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "brief"
              ? "bg-white/12 text-white"
              : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          Event Brief
        </button>
        <button
          type="button"
          onClick={() => setMode("copilot")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "copilot"
              ? "bg-white/12 text-white"
              : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          Copilot &amp; Disruptions
        </button>
      </div>

      {/* Scrollable Rail Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {mode === "brief" ? (
          <form
            id="tridev-brief-form"
            onSubmit={(e) => {
              e.preventDefault();
              onDeployTrio();
            }}
            className="space-y-3"
          >
            {/* Quick Presets */}
            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                Sample presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BRIEF_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onBriefChange(preset.brief)}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-zinc-200 transition-colors hover:border-teal-400/40 hover:bg-white/10"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="event-title"
                  className="mb-1 block text-xs font-medium text-zinc-300"
                >
                  Event title *
                </label>
                <input
                  id="event-title"
                  name="eventTitle"
                  type="text"
                  required
                  value={brief.eventTitle}
                  onChange={(e) =>
                    onBriefChange({ ...brief, eventTitle: e.target.value })
                  }
                  placeholder="Annual Tech Fest"
                  className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-3 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="event-type"
                  className="mb-1 block text-xs font-medium text-zinc-300"
                >
                  Event type *
                </label>
                <select
                  id="event-type"
                  name="eventType"
                  value={
                    EVENT_TYPE_OPTIONS.includes(
                      brief.eventType as (typeof EVENT_TYPE_OPTIONS)[number]
                    )
                      ? brief.eventType
                      : "Custom"
                  }
                  onChange={(e) =>
                    onBriefChange({
                      ...brief,
                      eventType:
                        e.target.value === "Custom" ? "Custom Event" : e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-3 py-2 text-sm text-white"
                >
                  {EVENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="event-date"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Date *
                  </label>
                  <input
                    id="event-date"
                    name="date"
                    type="date"
                    required
                    value={brief.date}
                    onChange={(e) =>
                      onBriefChange({ ...brief, date: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-2.5 py-2 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="expected-guests"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Guests *
                  </label>
                  <input
                    id="expected-guests"
                    name="expectedGuests"
                    type="number"
                    min={1}
                    required
                    value={brief.expectedGuests}
                    onChange={(e) =>
                      onBriefChange({
                        ...brief,
                        expectedGuests: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-2.5 py-2 font-mono text-sm text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_84px] gap-2">
                <div>
                  <label
                    htmlFor="budget-amount"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Total budget *
                  </label>
                  <input
                    id="budget-amount"
                    name="budgetAmount"
                    type="number"
                    min={0}
                    required
                    value={brief.budgetAmount}
                    onChange={(e) =>
                      onBriefChange({
                        ...brief,
                        budgetAmount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-3 py-2 font-mono text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="currency"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Currency
                  </label>
                  <select
                    id="currency"
                    name="currency"
                    value={brief.currency}
                    onChange={(e) =>
                      onBriefChange({
                        ...brief,
                        currency: e.target.value as "INR" | "USD",
                      })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-2 py-2 font-mono text-sm text-white"
                  >
                    <option value="INR">INR ₹</option>
                    <option value="USD">USD $</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="start-time"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Start time
                  </label>
                  <input
                    id="start-time"
                    type="time"
                    value={brief.startTime}
                    onChange={(e) =>
                      onBriefChange({ ...brief, startTime: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="end-time"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    End time
                  </label>
                  <input
                    id="end-time"
                    type="time"
                    value={brief.endTime}
                    onChange={(e) =>
                      onBriefChange({ ...brief, endTime: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0d1016] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Optional Context Toggle */}
            <div className="rounded-lg border border-white/10 bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setShowOptional(!showOptional)}
                aria-expanded={showOptional}
                className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.6} />
                  Optional venue &amp; capacity
                </span>
                {showOptional ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showOptional && (
                <div className="space-y-2 border-t border-white/10 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="city-loc" className="mb-1 block text-[11px] text-zinc-400">
                        City / venue
                      </label>
                      <input
                        id="city-loc"
                        type="text"
                        value={brief.cityOrLocation}
                        onChange={(e) =>
                          onBriefChange({ ...brief, cityOrLocation: e.target.value })
                        }
                        placeholder="Main Auditorium"
                        className="w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="venue-cap" className="mb-1 block text-[11px] text-zinc-400">
                        Venue capacity
                      </label>
                      <input
                        id="venue-cap"
                        type="number"
                        min={1}
                        value={brief.venueCapacity ?? ""}
                        onChange={(e) =>
                          onBriefChange({
                            ...brief,
                            venueCapacity: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        placeholder="Optional"
                        className="w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="venue-mode" className="mb-1 block text-[11px] text-zinc-400">
                      Setting
                    </label>
                    <select
                      id="venue-mode"
                      value={brief.venueMode}
                      onChange={(e) =>
                        onBriefChange({
                          ...brief,
                          venueMode: e.target.value as EventBrief["venueMode"],
                        })
                      }
                      className="w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="indoor">Indoor</option>
                      <option value="outdoor">Outdoor</option>
                      <option value="hybrid">Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="special-notes" className="mb-1 block text-[11px] text-zinc-400">
                      Constraints / notes
                    </label>
                    <textarea
                      id="special-notes"
                      rows={2}
                      value={brief.specialConstraints}
                      onChange={(e) =>
                        onBriefChange({
                          ...brief,
                          specialConstraints: e.target.value,
                        })
                      }
                      placeholder="Keynote timing, dietary rules, Wi-Fi needs…"
                      className="w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Recursive Custom Fields & Nested Groups */}
            <div className="pt-1">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Custom fields &amp; nested groups
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {brief.customFields.length} root
                </span>
              </div>
              <CustomFieldsBuilder
                nodes={brief.customFields}
                currency={brief.currency}
                onChange={(next) =>
                  onBriefChange({ ...brief, customFields: next })
                }
              />
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs text-zinc-300">
              <p className="font-medium text-white">
                Live Change &amp; Copilot Instructions
              </p>
              <p className="mt-1 text-zinc-400">
                Report disruptions or request targeted edits. TRIDEV proposes a Before/After patch and waits for your approval—manual edits are never overwritten silently.
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                Test live disruption scenarios
              </span>
              <div className="space-y-1.5">
                {QUICK_DISRUPTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!hasPlan || isRunning}
                    onClick={() => onSubmitInstruction(prompt)}
                    className="flex w-full items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-left text-xs text-amber-100 transition-colors hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" strokeWidth={1.6} />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
              {!hasPlan && (
                <p className="mt-2 text-[11px] text-zinc-500">
                  Run Deploy TRIDEV from the Event Brief tab first to unlock live disruption testing.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {mode === "brief" && (
        <div className="space-y-1.5 border-t border-white/10 bg-[#10131a]/95 px-3 pt-2.5 pb-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-400 hover:text-zinc-200">
              <input
                type="checkbox"
                checked={forceLive}
                onChange={(e) => onToggleForceLive(e.target.checked)}
                className="h-3.5 w-3.5 accent-teal-400"
              />
              <span>Force live AI</span>
            </label>
            <span className="font-mono text-[10px] text-zinc-500">
              {forceLive
                ? "Live API"
                : hasCacheHit
                  ? "Cached match (0 tokens)"
                  : "Live API (new brief)"}
            </span>
          </div>
          <button
            type="submit"
            form="tridev-brief-form"
            disabled={isRunning}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {isRunning ? "TRIDEV Running…" : "Deploy TRIDEV"}
          </button>
        </div>
      )}

      {/* Stitch-style Persistent Bottom Prompt + Voice Composer */}
      <form
        onSubmit={handleComposerSubmit}
        className="border-t border-white/10 bg-[#0d1016]/95 p-3"
      >
        {voiceNote && (
          <p className="mb-1.5 text-[11px] text-teal-300" role="status">
            {voiceNote}
          </p>
        )}
        <div className="rounded-xl border border-white/12 bg-[#141821] p-2">
          <textarea
            rows={2}
            value={composerText}
            onChange={(e) => setComposerText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleComposerSubmit(e);
              }
            }}
            placeholder={
              hasPlan
                ? "Instruct TRIDEV or report a change (e.g. Chief guest 1 hr late)…"
                : "Add a requirement or speak your event idea…"
            }
            className="w-full resize-none bg-transparent px-1 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <div className="mt-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={toggleVoice}
              title={
                speechSupported
                  ? "Voice dictation (Web Speech API)"
                  : "Voice dictation unavailable in this browser"
              }
              aria-label={isRecording ? "Stop voice dictation" : "Start voice dictation"}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                isRecording
                  ? "border-rose-500/40 bg-rose-500/20 text-rose-200"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Stop
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Voice
                </>
              )}
            </button>

            <button
              type="submit"
              disabled={!composerText.trim() || isRunning}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3 w-3" strokeWidth={1.8} />
              {hasPlan ? "Send" : "Add Note"}
            </button>
          </div>
        </div>
      </form>
    </aside>
  );
}
