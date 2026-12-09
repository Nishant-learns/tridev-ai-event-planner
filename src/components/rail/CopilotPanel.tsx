"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, Zap } from "lucide-react";
import type { AgentLogEntry } from "@/lib/schema";
import {
  isSpeechRecognitionSupported,
  type SpeechRecognitionHandle,
  startVoiceDictation,
} from "@/lib/speech";

interface Props {
  agentLogs: AgentLogEntry[];
  hasPlan: boolean;
  isRunning: boolean;
  onSubmitInstruction: (text: string) => void;
  onAddBriefNote: (note: string) => void;
}

const QUICK_DISRUPTIONS = [
  "The chief guest will arrive one hour late.",
  "Expected guests increased from 300 to 400.",
  "Allocate ₹10,000 for prizes.",
];

const ACTOR_COLORS: Record<AgentLogEntry["actor"], { dot: string; text: string }> = {
  Mastermind: { dot: "bg-[#A8C7FA]", text: "text-[#A8C7FA]" },
  Workhorse: { dot: "bg-[#6DD58C]", text: "text-[#6DD58C]" },
  DevilsAdvocate: { dot: "bg-[#FDD663]", text: "text-[#FDD663]" },
  RealityCheck: { dot: "bg-[#A0A6AD]", text: "text-[#A0A6AD]" },
  User: { dot: "bg-[#E3E3E3]", text: "text-[#E3E3E3]" },
};

/**
 * Stitch-style AI Copilot feed, live disruption quick triggers, and voice/text composer.
 */
export function CopilotPanel({
  agentLogs,
  hasPlan,
  isRunning,
  onSubmitInstruction,
  onAddBriefNote,
}: Props) {
  const [composerText, setComposerText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
  }, []);

  const toggleVoice = () => {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const handle = startVoiceDictation({
      onTranscript: (text) => {
        setComposerText(text);
        setVoiceNote("Voice captured — review or press Send.");
      },
      onError: (msg) => {
        setVoiceNote(msg);
        setIsRecording(false);
      },
      onEnd: () => setIsRecording(false),
    });

    if (handle) {
      recognitionRef.current = handle;
      setIsRecording(true);
      setVoiceNote("Listening… speak your update or disruption.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed || isRunning) return;
    if (!hasPlan) {
      onAddBriefNote(trimmed);
      setComposerText("");
      setVoiceNote("Added to Event Brief. Click Plan Event to run TRIDEV.");
      return;
    }
    onSubmitInstruction(trimmed);
    setComposerText("");
    setVoiceNote(null);
  };

  return (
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

      <div className="stitch-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3">
        {agentLogs.slice(0, 4).map((entry) => {
          const style = ACTOR_COLORS[entry.actor];
          return (
            <div key={entry.id} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
                <span className={`text-[11px] font-semibold ${style.text}`}>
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

      <form onSubmit={handleSubmit} className="p-3">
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
                handleSubmit(e);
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
              {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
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
  );
}
