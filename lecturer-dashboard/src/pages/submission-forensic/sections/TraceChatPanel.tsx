
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Send,
  User,
  Loader2,
  AlertCircle,
  Trash2,
  ShieldCheck,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Api, getApiError } from "../../../lib/api";
import type { TraceChatMessage } from "../../../lib/api";

const SUGGESTED_QUESTIONS = [
  "What was the largest insertion in this submission?",
  "Explain the unusual activity recorded in this document.",
  "What does the recorded writing history tell us?",
  "What are the limitations of this forensic evidence?",
];

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionConstructor {
  new (): BrowserSpeechRecognition;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

type VoiceState = "idle" | "listening" | "thinking" | "speaking";

interface TraceChatPanelProps {
  submissionId: number;
}

/* Reusable TRACE AI logo */
function TraceLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <img
      src="/trace-logo.png"
      alt="TRACE AI"
      className={`${className} shrink-0 object-contain`}
      draggable={false}
    />
  );
}



const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] disabled:cursor-not-allowed disabled:opacity-40";

export default function TraceChatPanel({
  submissionId,
}: TraceChatPanelProps) {
  const [messages, setMessages] = useState<TraceChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [lastNotice, setLastNotice] = useState("");
  const [lastModel, setLastModel] = useState("");

  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");

  const conversationEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const voiceModeRef = useRef(false);
  const sendingRef = useRef(false);
  const listeningRef = useRef(false);
  const voiceEnabledRef = useRef(true);

  const pendingTranscriptRef = useRef("");
  const baseQuestionRef = useRef("");

  const startListeningRef = useRef<() => void>(() => {});
  const sendMessageRef = useRef<(text: string) => void>(() => {});


  // Detect browser speech recognition support.
  useEffect(() => {
    const speechWindow = window as SpeechRecognitionWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    setSpeechSupported(Boolean(Recognition));
  }, []);




  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;

    if (!voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);

      if (voiceModeRef.current && !sendingRef.current) {
        window.setTimeout(() => startListeningRef.current(), 300);
      }
    }
  }, [voiceEnabled]);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      voiceModeRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [submissionId]);

  const stopSpeaking = useCallback(() => {
    // Invalidate the current utterance before cancelling it.
    // This prevents its onend/onerror callback from restarting listening.
    activeUtteranceRef.current = null;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setSpeaking(false);
  }, []);

  const startListening = useCallback(() => {
    if (
      !voiceModeRef.current ||
      sendingRef.current ||
      listeningRef.current ||
      recognitionRef.current
    ) {
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceError("Speech recognition is not supported by this browser.");
      setVoiceMode(false);
      voiceModeRef.current = false;
      return;
    }

    try {
      pendingTranscriptRef.current = "";
      baseQuestionRef.current = question.trim();

      const recognition = new Recognition();

      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        listeningRef.current = true;
        setListening(true);
        setSpeaking(false);
        setVoiceState("listening");
        setVoiceError("");
      };

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;

          if (result.isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (finalTranscript) {
          pendingTranscriptRef.current += finalTranscript;
        }

        const preview = [
          baseQuestionRef.current,
          pendingTranscriptRef.current,
          interimTranscript,
        ]
          .filter(Boolean)
          .join(" ");

        setQuestion(preview);
      };

      recognition.onerror = (event) => {
        const errors: Record<string, string> = {
          "not-allowed":
            "Microphone access was denied. Allow microphone access in your browser.",
          "service-not-allowed":
            "The browser speech recognition service is unavailable.",
          "no-speech": "No speech was detected.",
          "audio-capture": "No microphone was detected.",
          network:
            "Speech recognition could not connect. Check your internet connection.",
          aborted: "",
        };

        const message =
          errors[event.error] ?? `Recognition error: ${event.error}`;

        if (message) setVoiceError(message);
      };

      recognition.onend = () => {
        listeningRef.current = false;
        setListening(false);

        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }

        if (!voiceModeRef.current) {
          setVoiceState("idle");
          return;
        }

        const transcript = pendingTranscriptRef.current.trim();
        const base = baseQuestionRef.current.trim();

        if (transcript) {
          const completeQuestion = [base, transcript]
            .filter(Boolean)
            .join(" ");

          pendingTranscriptRef.current = "";
          baseQuestionRef.current = "";

          setVoiceState("thinking");
          sendMessageRef.current(completeQuestion);
          return;
        }

        setVoiceState("listening");

        window.setTimeout(() => {
          startListeningRef.current();
        }, 500);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      listeningRef.current = false;
      setListening(false);
      setVoiceError(
        "Could not start the microphone. Check browser permissions."
      );
    }
  }, [question]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const speakResponse = useCallback(
    (text: string) => {
      if (!voiceModeRef.current || !voiceEnabledRef.current) {
        setVoiceState("idle");

        if (voiceModeRef.current) {
          window.setTimeout(() => startListeningRef.current(), 400);
        }

        return;
      }

      if (typeof window.speechSynthesis === "undefined") {
        setVoiceError("Speech output is unavailable in this browser.");
        window.setTimeout(() => startListeningRef.current(), 400);
        return;
      }

      activeUtteranceRef.current = null;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      activeUtteranceRef.current = utterance;

      // Load the voice selected in Settings → TRACE AI.
      const savedVoiceURI = localStorage.getItem("docusphere_trace_voice");

      const availableVoices = window.speechSynthesis.getVoices();

      const selectedVoice = availableVoices.find(
        (voice) => voice.voiceURI === savedVoiceURI
      );

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else {
        utterance.lang = "en-US";
      }

      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;

      utterance.onstart = () => {
        setSpeaking(true);
        setVoiceState("speaking");
      };

      const resumeListening = () => {
        if (activeUtteranceRef.current !== utterance) {
          return;
        }

        activeUtteranceRef.current = null;
        setSpeaking(false);

        if (voiceModeRef.current) {
          setVoiceState("listening");

          window.setTimeout(() => {
            startListeningRef.current();
          }, 500);
        } else {
          setVoiceState("idle");
        }
      };

      utterance.onend = resumeListening;
      utterance.onerror = resumeListening;

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();

      if (!trimmed || sendingRef.current || !submissionId) {
        if (voiceModeRef.current && !sendingRef.current) {
          window.setTimeout(() => startListeningRef.current(), 400);
        }
        return;
      }

      sendingRef.current = true;
      setSending(true);

      recognitionRef.current?.abort();
      recognitionRef.current = null;

      listeningRef.current = false;
      setListening(false);

      stopSpeaking();

      setError("");
      setVoiceError("");
      setQuestion("");
      setVoiceState("thinking");

      const previousMessages = messages
        .filter((message) => message.content.trim())
        .slice(-10);

      const userMessage: TraceChatMessage = {
        role: "user",
        content: trimmed,
      };

      setMessages((current) => [...current, userMessage]);

      try {
        const response = await Api.traceChat(submissionId, {
          question: trimmed,
          history: previousMessages,
        });

        const assistantMessage: TraceChatMessage = {
          role: "assistant",
          content: response.answer,
        };

        setMessages((current) => [...current, assistantMessage]);

        setLastNotice(response.analysis_notice || "");
        setLastModel(response.model || "");

        speakResponse(response.answer);
      } catch (err) {
        setError(getApiError(err));

        setMessages((current) => {
          const updated = [...current];
          const lastMessage = updated[updated.length - 1];

          if (
            lastMessage?.role === "user" &&
            lastMessage.content === trimmed
          ) {
            updated.pop();
          }

          return updated;
        });

        setQuestion(trimmed);

        if (voiceModeRef.current) {
          window.setTimeout(() => startListeningRef.current(), 700);
        }
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [messages, submissionId, speakResponse, stopSpeaking]
  );

  useEffect(() => {
    sendMessageRef.current = (text: string) => {
      void sendMessage(text);
    };
  }, [sendMessage]);

  const toggleVoiceMode = () => {
    if (voiceModeRef.current) {
      voiceModeRef.current = false;
      setVoiceMode(false);

      recognitionRef.current?.abort();
      recognitionRef.current = null;

      listeningRef.current = false;
      setListening(false);

      stopSpeaking();

      pendingTranscriptRef.current = "";
      setVoiceState("idle");
      setVoiceError("");
      return;
    }

    if (!speechSupported) {
      setVoiceError("Your browser does not support speech recognition.");
      return;
    }

    voiceModeRef.current = true;
    setVoiceMode(true);
    setVoiceError("");
    setError("");

    startListeningRef.current();
  };


  const handleMicrophoneClick = () => {
  // If TRACE is speaking, interrupt it and give control to the user.
  if (voiceModeRef.current && voiceState === "speaking") {
    stopSpeaking();
    setVoiceState("listening");

    window.setTimeout(() => {
      startListeningRef.current();
    }, 300);

    return;
  }

  // Otherwise, start or end voice mode normally.
  toggleVoiceMode();
  };


  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(question);
  };

  const clearConversation = () => {
    if (sending) return;

    recognitionRef.current?.abort();
    recognitionRef.current = null;

    stopSpeaking();
    pendingTranscriptRef.current = "";

    setMessages([]);
    setQuestion("");
    setError("");
    setLastNotice("");
    setLastModel("");
    setVoiceError("");

    if (voiceModeRef.current) {
      window.setTimeout(() => startListeningRef.current(), 400);
    }
  };

  const voiceStateLabel: Record<VoiceState, string> = {
    idle: "Voice mode inactive",
    listening: "I'm listening...",
    thinking: "TRACE AI is thinking...",
    speaking: "TRACE AI is speaking...",
  };

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* Header */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-1.5">
            <TraceLogo className="h-full w-full" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-[var(--text-primary)]">
              TRACE AI Assistant
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Investigate this submission using text or voice.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          disabled={sending || messages.length === 0}
          className={`${secondaryButtonClass} w-full sm:w-auto`}
        >
          <Trash2 size={14} />
          Clear conversation
        </button>
      </div>

    
      

      {/* Evidence notice */}
      <div className="flex min-w-0 gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3 sm:p-4">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-indigo-500"
        />

        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Evidence-grounded investigation
          </p>

          <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
            TRACE AI uses recorded evidence to answer your questions.
            Its explanations are advisory. Verify important findings
            against the original evidence. Recorded activity alone does
            not establish AI authorship or academic misconduct.
          </p>
        </div>
      </div>

      {/* Conversation */}
      <section className="min-h-[360px] w-full min-w-0 space-y-4 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 sm:p-5">

        {/* Integrated voice status */}
        {voiceMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  voiceState === "listening"
                    ? "animate-pulse bg-indigo-500"
                    : voiceState === "thinking"
                      ? "animate-pulse bg-violet-500"
                      : voiceState === "speaking"
                        ? "animate-pulse bg-emerald-500"
                        : "bg-gray-400"
                }`}
              />
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {voiceStateLabel[voiceState]}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleVoiceMode}
              className="text-xs font-semibold text-red-500 hover:text-red-400"
            >
              End voice
            </button>
          </div>
        )}



        {messages.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-2">
              <TraceLogo className="h-full w-full" />
            </div>

            <h4 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
              Start an investigation conversation
            </h4>

            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
              Ask TRACE AI about insertions, document changes,
              writing activity, evidence references and limitations.
            </p>

            <div className="mt-6 w-full max-w-xl">
              <p className="mb-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Suggested questions
              </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(suggestion)}
                    className="min-w-0 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-3 py-3 text-left text-xs leading-5 text-[var(--text-secondary)] transition hover:border-indigo-400/40 hover:bg-indigo-500/5 hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((message, index) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex min-w-0 items-start gap-2 sm:gap-3 ${
                    isUser ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-primary)] ${
                      isUser
                        ? "bg-indigo-500/10"
                        : "bg-[var(--bg-tertiary)] p-1"
                    }`}
                  >
                    {isUser ? (
                      <User size={17} className="text-indigo-500" />
                    ) : (
                      <TraceLogo className="h-full w-full" />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] overflow-hidden rounded-2xl px-3 py-3 sm:px-4 ${
                      isUser
                        ? "rounded-tr-sm border border-indigo-500/20 bg-indigo-500/10"
                        : "rounded-tl-sm border border-[var(--border-primary)] bg-[var(--bg-tertiary)]"
                    }`}
                  >
                    <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                      {isUser ? "You" : "TRACE AI"}
                    </div>

                    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--text-secondary)]">
                      {message.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sending && (
          <div className="flex min-w-0 items-start gap-2 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-1">
              <TraceLogo className="h-full w-full" />
            </div>

            <div className="min-w-0 rounded-2xl rounded-tl-sm border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-3 py-3 sm:px-4">
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <Loader2 size={15} className="shrink-0 animate-spin text-indigo-500" />
                <span>TRACE AI is examining the evidence...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={conversationEndRef} />
      </section>

      {/* Errors */}
      {(error || voiceError) && (
        <div className="flex min-w-0 items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />

          <div className="min-w-0 flex-1 space-y-1">
            {error && (
              <>
                <p className="text-sm font-medium text-red-500">
                  Message could not be sent
                </p>
                <p className="break-words text-xs leading-5 text-[var(--text-secondary)]">
                  {error}
                </p>
              </>
            )}

            {voiceError && (
              <p className="break-words text-xs leading-5 text-[var(--text-secondary)]">
                {voiceError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Unified text and voice composer */}
      <form onSubmit={handleSubmit} className="w-full min-w-0 space-y-3">
        <div className="flex min-w-0 items-end gap-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-2 transition focus-within:border-indigo-500/50">
          {/* Microphone */}
          <button
            type="button"
            onClick={handleMicrophoneClick}
            disabled={!speechSupported || sending}
            title={
              voiceState === "speaking"
                ? "Interrupt TRACE AI and speak"
                : voiceMode
                  ? "End voice conversation"
                  : "Start voice conversation"
            }
            
            aria-label={
              voiceState === "speaking"
                ? "Interrupt TRACE AI and speak"
                : voiceMode
                  ? "End voice conversation"
                  : "Start voice conversation"
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition disabled:cursor-not-allowed disabled:opacity-40 ${
              voiceMode
                ? "bg-red-500/10 text-red-500 hover:bg-red-500/20"
                : "bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-indigo-500/10 hover:text-indigo-500"
            }`}
          >
            {voiceMode ? <MicOff size={19} /> : <Mic size={19} />}
          </button>

          {/* Message input */}
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();

                if (!sending) {
                  void sendMessage(question);
                }
              }
            }}
            rows={2}
            maxLength={4000}
            disabled={sending}
            placeholder={
              listening
                ? "Listening... speak naturally"
                : "Ask TRACE AI a question..."
            }
            className="max-h-40 min-h-[52px] min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-6 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] disabled:opacity-50 sm:px-3"
          />

          {/* Send */}
          <button
            type="submit"
            disabled={sending || !question.trim()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
          >
            {sending ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        {/* Voice preferences */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setVoiceEnabled((current) => !current)}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              {voiceEnabled ? (
                <>
                  <Volume2 size={14} className="text-emerald-500" />
                  Spoken responses on
                </>
              ) : (
                <>
                  <VolumeX size={14} />
                  Spoken responses off
                </>
              )}
            </button>

            
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            {question.length}/4000
          </p>
        </div>

        <p className="px-1 text-xs text-[var(--text-muted)]">
          Enter to send · Shift + Enter for a new line · Microphone for voice
        </p>
      </form>

      {/* Response metadata */}
      {(lastModel || lastNotice) && (
        <div className="min-w-0 space-y-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3">
          {lastModel && (
            <p className="break-words text-xs text-[var(--text-muted)]">
              Response engine:{" "}
              <span className="font-medium text-[var(--text-secondary)]">
                {lastModel}
              </span>
            </p>
          )}

          {lastNotice && (
            <p className="break-words text-xs leading-5 text-[var(--text-muted)]">
              {lastNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
