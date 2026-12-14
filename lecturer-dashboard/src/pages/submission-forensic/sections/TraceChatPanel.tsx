
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Bot,
  Send,
  User,
  Sparkles,
  Loader2,
  AlertCircle,
  Trash2,
  ShieldCheck,
  MessageSquare,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  AudioLines,
  Radio,
  Square,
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
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState("");

  const conversationEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const voiceModeRef = useRef(false);
  const sendingRef = useRef(false);
  const listeningRef = useRef(false);
  const voiceEnabledRef = useRef(true);

  const pendingTranscriptRef = useRef("");
  const baseQuestionRef = useRef("");

  const startListeningRef = useRef<() => void>(() => {});
  const sendMessageRef = useRef<(text: string) => void>(() => {});

  const selectedVoiceRef = useRef("");

  const [voiceState, setVoiceState] = useState<VoiceState>("idle");

  // Detect speech recognition and load browser voices.
  useEffect(() => {
    const speechWindow = window as SpeechRecognitionWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    setSpeechSupported(Boolean(Recognition));

    if (!("speechSynthesis" in window)) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();

      setAvailableVoices(voices);

      if (!voices.length) return;

      setSelectedVoice((current) => {
        if (current && voices.some((voice) => voice.voiceURI === current)) {
          return current;
        }

        // Prefer an English female-sounding voice where available.
        const englishVoices = voices.filter((voice) =>
          voice.lang.toLowerCase().startsWith("en")
        );

        const femaleVoice = englishVoices.find((voice) =>
          /female|woman|zira|jenny|aria|samantha|susan|hazel|eva|sara|victoria|karen|moira|tessa|serena/i.test(
            voice.name
          )
        );

        const preferred = femaleVoice || englishVoices[0] || voices[0];

        selectedVoiceRef.current = preferred.voiceURI;

        return preferred.voiceURI;
      });
    };

    loadVoices();

    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    selectedVoiceRef.current = selectedVoice;
  }, [selectedVoice]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;

    if (!voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);

      if (voiceModeRef.current && !sendingRef.current) {
        window.setTimeout(() => {
          startListeningRef.current();
        }, 300);
      }
    }
  }, [voiceEnabled]);

  // Automatically scroll to the newest conversation message.
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  // Stop all voice activity when changing submissions or unmounting.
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
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setSpeaking(false);
  }, []);

  const startListening = useCallback(() => {
    if (!voiceModeRef.current || sendingRef.current || listeningRef.current) {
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
          "not-allowed": "Microphone access was denied. Allow microphone access in your browser.",
          "service-not-allowed": "The browser speech recognition service is unavailable.",
          "no-speech": "No speech was detected.",
          "audio-capture": "No microphone was detected.",
          network: "Speech recognition could not connect. Check your internet connection.",
          aborted: "",
        };

        const message = errors[event.error] ?? `Recognition error: ${event.error}`;

        if (message) {
          setVoiceError(message);
        }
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

          // Automatically submit the completed spoken question.
          sendMessageRef.current(completeQuestion);
          return;
        }

        // If no speech was detected, continue listening.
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
      setVoiceError("Could not start the microphone. Check browser permissions.");
    }
  }, [question]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const speakResponse = useCallback((text: string) => {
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

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    const voice = availableVoices.find(
      (item) => item.voiceURI === selectedVoiceRef.current
    );

    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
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
  }, [availableVoices]);

  const sendMessage = useCallback(async (text: string) => {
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
  }, [messages, submissionId, speakResponse, stopSpeaking]);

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

    // The initial microphone request happens directly after the click.
    startListeningRef.current();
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
    <div className="space-y-5">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-indigo-500/10 p-2">
            <Sparkles size={20} className="text-indigo-400" />
          </div>

          <div>
            <h3 className="font-semibold text-white">TRACE AI Assistant</h3>
            <p className="text-xs text-slate-500">
              Investigate this submission using text or voice.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          disabled={sending || messages.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
        >
          <Trash2 size={14} />
          Clear conversation
        </button>
      </div>

      {/* Voice mode controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">Voice conversation</p>
            <p className="mt-1 text-xs text-slate-500">
              Hands-free conversation with TRACE AI.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleVoiceMode}
            disabled={!speechSupported}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-40 ${
              voiceMode
                ? "bg-red-500 text-white hover:bg-red-400"
                : "bg-indigo-500 text-white hover:bg-indigo-400"
            }`}
          >
            {voiceMode ? <MicOff size={17} /> : <Mic size={17} />}
            {voiceMode ? "End voice mode" : "Start voice mode"}
          </button>
        </div>

        {/* Animated voice visual */}
        <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-6">
          <div className="relative flex h-28 w-28 items-center justify-center">
            {voiceMode && (
              <>
                <div
                  className={`absolute inset-0 rounded-full border ${
                    voiceState === "speaking"
                      ? "border-emerald-400/30 animate-ping"
                      : voiceState === "listening"
                        ? "border-indigo-400/30 animate-pulse"
                        : "border-violet-400/20"
                  }`}
                />
                <div className="absolute inset-2 rounded-full border border-indigo-400/15 animate-pulse" />
              </>
            )}

            <div
              className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-all duration-500 ${
                voiceState === "listening"
                  ? "bg-indigo-500/20 text-indigo-300 shadow-lg shadow-indigo-500/20"
                  : voiceState === "thinking"
                    ? "bg-violet-500/20 text-violet-300"
                    : voiceState === "speaking"
                      ? "bg-emerald-500/20 text-emerald-300 shadow-lg shadow-emerald-500/20"
                      : "bg-slate-800 text-slate-400"
              }`}
            >
              {voiceState === "thinking" ? (
                <Loader2 size={34} className="animate-spin" />
              ) : voiceState === "listening" ? (
                <Mic size={34} className="animate-pulse" />
              ) : voiceState === "speaking" ? (
                <AudioLines size={38} className="animate-pulse" />
              ) : (
                <Bot size={36} />
              )}
            </div>
          </div>

          <p className="mt-4 text-base font-semibold text-white">
            {voiceMode ? voiceStateLabel[voiceState] : "Meet TRACE AI"}
          </p>

          <p className="mt-1 text-center text-xs text-slate-500">
            {voiceMode
              ? voiceState === "listening"
                ? "Speak naturally. Your question will be sent automatically."
                : voiceState === "thinking"
                  ? "Please wait while I prepare your answer."
                  : voiceState === "speaking"
                    ? "I'll listen again when I've finished speaking."
                    : "Voice conversation is paused."
              : "Start voice mode to begin a hands-free conversation."}
          </p>

          {/* Animated waveform */}
          <div className="mt-5 flex h-8 items-center justify-center gap-1">
            {Array.from({ length: 19 }).map((_, index) => (
              <div
                key={index}
                className={`w-1 rounded-full transition-all duration-300 ${
                  voiceState === "speaking"
                    ? "bg-emerald-400 animate-pulse"
                    : voiceState === "listening"
                      ? "bg-indigo-400 animate-pulse"
                      : voiceState === "thinking"
                        ? "bg-violet-400 animate-pulse"
                        : "bg-slate-700"
                }`}
                style={{
                  height:
                    voiceState === "speaking"
                      ? `${10 + ((index * 7) % 19)}px`
                      : voiceState === "listening"
                        ? `${8 + ((index * 5) % 17)}px`
                        : voiceState === "thinking"
                          ? `${8 + ((index * 3) % 13)}px`
                          : "5px",
                  animationDelay: `${index * 45}ms`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Voice selector and speech settings */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-400">
              TRACE AI voice
            </label>

            <select
              value={selectedVoice}
              onChange={(event) => setSelectedVoice(event.target.value)}
              disabled={voiceMode || availableVoices.length === 0}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-400 disabled:opacity-50"
            >
              {availableVoices.length === 0 && (
                <option value="">Loading available voices...</option>
              )}

              {availableVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setVoiceEnabled((current) => !current)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800"
            >
              {voiceEnabled ? (
                <>
                  <Volume2 size={17} className="text-emerald-400" />
                  Spoken responses on
                </>
              ) : (
                <>
                  <VolumeX size={17} />
                  Spoken responses off
                </>
              )}
            </button>
          </div>
        </div>

        {voiceMode && (
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <Radio size={14} className="animate-pulse" />
            Continuous voice session active
          </div>
        )}
      </div>

      {/* Responsible-use notice */}
      <div className="flex gap-3 rounded-xl border border-indigo-400/15 bg-indigo-500/5 p-4">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-indigo-300" />

        <div>
          <p className="text-sm font-medium text-white">
            Evidence-grounded investigation
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            TRACE AI uses recorded evidence to answer your questions.
            Its explanations are advisory. Verify important findings
            against the original evidence. Recorded activity alone does
            not establish AI authorship or academic misconduct.
          </p>
        </div>
      </div>

      {/* Conversation */}
      <div className="min-h-[360px] space-y-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4">
              <MessageSquare size={30} className="text-indigo-300" />
            </div>

            <h4 className="mt-4 text-lg font-semibold text-white">
              Start an investigation conversation
            </h4>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
              Ask TRACE AI about insertions, document changes,
              writing activity, evidence references and limitations.
            </p>

            <div className="mt-6 w-full max-w-xl">
              <p className="mb-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Suggested questions
              </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(suggestion)}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-3 text-left text-xs leading-5 text-slate-300 transition hover:border-indigo-400/30 hover:bg-indigo-500/5 hover:text-white disabled:opacity-50"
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
                  className={`flex items-start gap-3 ${
                    isUser ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isUser
                        ? "bg-indigo-500/15 text-indigo-300"
                        : "bg-slate-800 text-emerald-300"
                    }`}
                  >
                    {isUser ? <User size={17} /> : <Bot size={18} />}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "rounded-tr-sm border border-indigo-400/20 bg-indigo-500/10"
                        : "rounded-tl-sm border border-slate-800 bg-slate-900"
                    }`}
                  >
                    <div className="mb-2 text-xs font-semibold text-white">
                      {isUser ? "You" : "TRACE AI"}
                    </div>

                    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                      {message.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sending && (
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-emerald-300">
              <Bot size={18} />
            </div>

            <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900 px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Loader2 size={15} className="animate-spin text-indigo-400" />
                TRACE AI is examining the evidence...
              </div>
            </div>
          </div>
        )}

        <div ref={conversationEndRef} />
      </div>

      {/* Errors */}
      {(error || voiceError) && (
        <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />

          <div className="min-w-0 flex-1 space-y-1">
            {error && (
              <>
                <p className="text-sm font-medium text-red-300">
                  Message could not be sent
                </p>
                <p className="break-words text-xs leading-5 text-slate-400">
                  {error}
                </p>
              </>
            )}

            {voiceError && (
              <p className="break-words text-xs leading-5 text-slate-400">
                {voiceError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Text chat remains available */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2 transition focus-within:border-indigo-400/50">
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
            placeholder="Type a question or start voice mode..."
            className="max-h-40 min-h-[52px] flex-1 resize-y bg-transparent px-3 py-2 text-sm leading-6 text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={sending || !question.trim()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}

            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        <div className="flex justify-between gap-3 px-1">
          <p className="text-xs text-slate-500">
            Enter to send · Shift + Enter for a new line
          </p>

          <p className="text-xs text-slate-500">
            {question.length}/4000
          </p>
        </div>
      </form>

      {/* Response metadata */}
      {(lastModel || lastNotice) && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
          {lastModel && (
            <p className="text-xs text-slate-500">
              Response engine:{" "}
              <span className="font-medium text-slate-300">
                {lastModel}
              </span>
            </p>
          )}

          {lastNotice && (
            <p className="text-xs leading-5 text-slate-500">
              {lastNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

