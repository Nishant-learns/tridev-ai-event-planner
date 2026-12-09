"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Calendar,
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  PanelLeftClose,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from "lucide-react";
import { BRIEF_PRESETS, EVENT_TYPE_OPTIONS } from "@/lib/presets";
import type { AgentLogEntry, EventBrief } from "@/lib/schema";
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
  agentLogs: AgentLogEntry[];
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
];

export function LeftCommandRail({
  brief,
  agentLogs,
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
  const [showOptional, setShowOptional] = useState(false);
  const [showNestedFields, setShowNestedFields] = useState(false);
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
      setVoiceNote("Voice input unavailable in this browser. Type below.");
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
        setVoiceNote("Voice captured — edit or press Send.");
      };
      rec.onerror = (event) => {
        setVoiceNote(`Mic error (${event.error}). Type directly.`);
        setIsRecording(false);
      };
      rec.onend = () => setIsRecording(false);
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
      setVoiceNote("Listening… speak your update or disruption.");
    } catch {
      setVoiceNote("Microphone permission denied.");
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
      setVoiceNote("Added to Event Brief. Click Plan Event to run TRIDEV.");
      return;
    }
    onSubmitInstruction(trimmed);
    setComposerText("");
    setVoiceNote(null);
  };

  if (collapsed) return null;

  const recentLogs = agentLogs.slice(0, 4);

  return (
    <aside
      aria-label="TRIDEV Event Brief and AI Copilot Rail"
      className="flex w-full flex-col justify-between border-b border-[#2D2F34] bg-[#131314] lg:h-screen lg:w-[308px] lg:min-w-[296px] lg:border-r lg:border-b-0"
    >
      {/* TOP: BRAND HEADER + EVENT BRIEF */}
      <div className="flex flex-col border-b border-[#2D2F34]">
        <div className="flex items-center justify-between gap-2 border-b border-[#232529] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#2D2F34] bg-[#282A2E] text-[#A8C7FA]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
            </span>
            <span className="text-[13px] font-semibold tracking-wide text-[#E3E3E3]">
              TRIDEV
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#282A2E] px-2 py-0.5 font-mono text-[11px] text-[#A0A6AD]">
              v2.4
            </span>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="hidden rounded-md p-1 text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3] lg:inline-flex"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 pt-2.5 pb-1.5">
          <span className="text-[11px] font-semibold tracking-wider text-[#A0A6AD] uppercase">
            Event Brief
          </span>
          <span className="font-mono text-[11px] text-[#6DD58C]">Synced</span>
        </div>

        <form
          id="event-brief-form"
          onSubmit={(e) => {
            e.preventDefault();
            onDeployTrio();
          }}
          className="flex flex-col"
        >
          <div className="stitch-scroll flex max-h-[340px] flex-col gap-2 overflow-y-auto px-4 pb-2.5">
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1">
              {BRIEF_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onBriefChange(preset.brief)}
                  className="rounded-md border border-[#2D2F34] bg-[#1E1F22] px-2 py-1 text-[10.5px] text-[#A0A6AD] transition-colors hover:border-[#A8C7FA]/50 hover:text-[#E3E3E3]"
                >
                  {preset.label.split(" (")[0]}
                </button>
              ))}
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                Event name *
              </span>
              <input
                id="brief-event-name"
                type="text"
                required
                value={brief.eventTitle}
                onChange={(e) =>
                  onBriefChange({ ...brief, eventTitle: e.target.value })
                }
                className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[13px] text-[#E3E3E3] transition-colors focus:border-[#A8C7FA] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                Event type *
              </span>
              <select
                id="brief-event-type"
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
                className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-3 py-1.5 text-[13px] text-[#E3E3E3] transition-colors focus:border-[#A8C7FA] focus:outline-none"
              >
                {EVENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-[1.15fr_0.85fr] gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                  Date *
                </span>
                <div className="relative flex items-center">
                  <Calendar
                    className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#9097A0]"
                    aria-hidden="true"
                  />
                  <input
                    id="brief-date"
                    type="date"
                    required
                    value={brief.date}
                    onChange={(e) =>
                      onBriefChange({ ...brief, date: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] py-1.5 pr-2 pl-8 font-mono text-[11px] text-[#E3E3E3] tabular-nums focus:border-[#A8C7FA] focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                  Window
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="time"
                    aria-label="Start time"
                    value={brief.startTime}
                    onChange={(e) =>
                      onBriefChange({ ...brief, startTime: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-1.5 py-1.5 font-mono text-[10.5px] text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="grid grid-cols-[1fr_72px_76px] gap-1.5">
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                  Budget *
                </span>
                <input
                  id="brief-budget"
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
                  className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-1.5 font-mono text-[12px] text-[#E3E3E3] tabular-nums focus:border-[#A8C7FA] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                  Curr
                </span>
                <select
                  aria-label="Currency"
                  value={brief.currency}
                  onChange={(e) =>
                    onBriefChange({
                      ...brief,
                      currency: e.target.value as "INR" | "USD",
                    })
                  }
                  className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-1.5 py-1.5 font-mono text-[11px] text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] font-medium text-[#A0A6AD]">
                  Guests *
                </span>
                <input
                  id="brief-visitors"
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
                  className="w-full rounded-lg border border-[#2D2F34] bg-[#1E1F22] px-2 py-1.5 font-mono text-[12px] text-[#E3E3E3] tabular-nums focus:border-[#A8C7FA] focus:outline-none"
                />
              </label>
            </div>

            {/* Nested Group 1: Venue & Technical Specs */}
            <div className="rounded-lg border border-[#2D2F34] bg-[#1E1F22]/60">
              <button
                type="button"
                onClick={() => setShowOptional(!showOptional)}
                aria-expanded={showOptional}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-[#E3E3E3] hover:bg-[#282A2E]/60"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#A0A6AD]" />
                  Venue &amp; Technical Specs
                </span>
                {showOptional ? (
                  <ChevronUp className="h-3.5 w-3.5 text-[#9097A0]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[#9097A0]" />
                )}
              </button>
              {showOptional && (
                <div className="space-y-2 border-t border-[#232529] px-2.5 pt-2 pb-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[#A0A6AD]">
                      Primary venue / city
                    </span>
                    <input
                      type="text"
                      value={brief.cityOrLocation}
                      onChange={(e) =>
                        onBriefChange({ ...brief, cityOrLocation: e.target.value })
                      }
                      placeholder="Main Auditorium"
                      className="w-full rounded-md border border-[#2D2F34] bg-[#282A2E]/70 px-2 py-1 text-[12px] text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-[#A0A6AD]">
                        Capacity
                      </span>
                      <input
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
                        className="w-full rounded-md border border-[#2D2F34] bg-[#282A2E]/70 px-2 py-1 font-mono text-[11px] text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-[#A0A6AD]">
                        Setting
                      </span>
                      <select
                        value={brief.venueMode}
                        onChange={(e) =>
                          onBriefChange({
                            ...brief,
                            venueMode: e.target.value as EventBrief["venueMode"],
                          })
                        }
                        className="w-full rounded-md border border-[#2D2F34] bg-[#282A2E]/70 px-2 py-1 text-[11px] text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                      >
                        <option value="indoor">Indoor</option>
                        <option value="outdoor">Outdoor</option>
                        <option value="hybrid">Hybrid</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Nested Group 2: Custom Fields & Nested Groups */}
            <div className="rounded-lg border border-[#2D2F34] bg-[#1E1F22]/60">
              <button
                type="button"
                onClick={() => setShowNestedFields(!showNestedFields)}
                aria-expanded={showNestedFields}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-[#E3E3E3] hover:bg-[#282A2E]/60"
              >
                <span>Nested Groups &amp; Custom Fields</span>
                <span className="font-mono text-[11px] text-[#FDD663]">
                  {brief.customFields.length}
                </span>
              </button>
              {showNestedFields && (
                <div className="border-t border-[#232529] px-2 pt-2 pb-2.5">
                  <CustomFieldsBuilder
                    nodes={brief.customFields}
                    currency={brief.currency}
                    onChange={(next) =>
                      onBriefChange({ ...brief, customFields: next })
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* Cache + Pinned Stitch Pill Buttons */}
          <div className="space-y-1.5 border-t border-[#232529] px-4 py-2.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#A0A6AD] hover:text-[#E3E3E3]">
                <input
                  type="checkbox"
                  checked={forceLive}
                  onChange={(e) => onToggleForceLive(e.target.checked)}
                  className="h-3 w-3 accent-[#A8C7FA]"
                />
                <span>Force live AI</span>
              </label>
              <span className="font-mono text-[#9097A0]">
                {forceLive
                  ? "Live API"
                  : hasCacheHit
                    ? "Cached match (0 tokens)"
                    : "Live API"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="add-field-btn"
                type="button"
                onClick={() => setShowNestedFields(true)}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22] px-2.5 py-1.5 text-[12px] font-medium text-[#A8C7FA] transition-colors hover:bg-[#282A2E]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add field</span>
              </button>

              <button
                id="plan-event-btn"
                type="submit"
                disabled={isRunning}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#A8C7FA] px-3 py-1.5 text-[12px] font-semibold text-[#041E49] transition-colors hover:bg-[#C2D7FC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isRunning ? "Running TRIDEV…" : "Plan Event"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* BOTTOM: STITCH-STYLE AI COPILOT */}
      <div className="flex min-h-[240px] flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-[#232529] px-4 py-2">
          <h2 className="text-[11px] font-semibold tracking-wider text-[#A0A6AD] uppercase">
            AI Copilot
          </h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A0A6AD]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6DD58C]" aria-hidden="true" />
            3 Agents
          </span>
        </div>

        {/* Conversational Feed + Quick Disruptions */}
        <div className="stitch-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3">
          {recentLogs.map((entry) => {
            const dotColor =
              entry.actor === "Mastermind"
                ? "bg-[#A8C7FA] text-[#A8C7FA]"
                : entry.actor === "Workhorse"
                  ? "bg-[#6DD58C] text-[#6DD58C]"
                  : entry.actor === "DevilsAdvocate"
                    ? "bg-[#FDD663] text-[#FDD663]"
                    : "bg-[#A0A6AD] text-[#A0A6AD]";
            const [bgDot, textRole] = dotColor.split(" ");
            return (
              <div key={entry.id} className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${bgDot}`} aria-hidden="true" />
                  <span className={`text-[11px] font-semibold ${textRole}`}>
                    {entry.actor}
                  </span>
                  <span className="ml-auto font-mono text-[10px] text-[#9097A0]">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-[11.5px] leading-snug text-[#A0A6AD]">
                  {entry.summary}
                </p>
              </div>
            );
          })}

          {hasPlan && (
            <div className="mt-1 space-y-1">
              <span className="block text-[10.5px] font-medium text-[#9097A0]">
                Test live interruption:
              </span>
              {QUICK_DISRUPTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onSubmitInstruction(q)}
                  className="flex w-full items-center gap-1.5 rounded-lg border border-[#2D2F34] bg-[#1E1F22]/80 px-2.5 py-1.5 text-left text-[11px] text-[#FDD663] transition-colors hover:border-[#FDD663]/50 hover:bg-[#282A2E] disabled:opacity-45"
                >
                  <Zap className="h-3 w-3 shrink-0" />
                  <span className="truncate">{q}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stitch Rounded-2xl Composer */}
        <form onSubmit={handleComposerSubmit} className="p-3">
          {voiceNote && (
            <p className="mb-1 text-[11px] text-[#A8C7FA]" role="status">
              {voiceNote}
            </p>
          )}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#2D2F34] bg-[#1E1F22] p-2.5 focus-within:border-[#A8C7FA]/70">
            <textarea
              id="copilot-input"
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
                  ? "Report disruption or ask agents to adjust..."
                  : "Add constraints or speak your event idea..."
              }
              className="w-full resize-none border-0 bg-transparent p-0 text-[12px] text-[#E3E3E3] placeholder:text-[#9097A0] focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={isRecording ? "Stop voice input" : "Voice input"}
                title={
                  speechSupported
                    ? "Voice input (Web Speech API)"
                    : "Voice unavailable in this browser"
                }
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  isRecording
                    ? "bg-rose-500/25 text-rose-300"
                    : "text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
                }`}
              >
                {isRecording ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>

              <button
                id="copilot-send-btn"
                type="submit"
                disabled={!composerText.trim() || isRunning}
                aria-label="Send message"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#A8C7FA] text-[#041E49] transition-colors hover:bg-[#C2D7FC] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </aside>
  );
}
