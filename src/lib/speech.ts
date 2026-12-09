export interface SpeechRecognitionHandle {
  stop: () => void;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Checks whether the current browser exposes Web Speech dictation.
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

/**
 * Starts a single-utterance Web Speech dictation session with graceful callbacks.
 */
export function startVoiceDictation(callbacks: {
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): SpeechRecognitionHandle | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError("Voice input unavailable in this browser. Type below.");
    return null;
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
      callbacks.onTranscript(transcript.trim());
    };
    rec.onerror = (event) => {
      callbacks.onError(`Mic error (${event.error}). Type directly.`);
      callbacks.onEnd();
    };
    rec.onend = callbacks.onEnd;
    rec.start();
    return { stop: () => rec.stop() };
  } catch {
    callbacks.onError("Microphone permission denied.");
    return null;
  }
}
