
import { useState } from "react";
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
} from "lucide-react";

import { Api, getApiError } from "../../../lib/api";

import type {
  TraceChatMessage,
} from "../../../lib/api";

const SUGGESTED_QUESTIONS = [
  "What was the largest insertion in this submission?",
  "Explain the unusual activity recorded in this document.",
  "What does the recorded writing history tell us?",
  "What are the limitations of this forensic evidence?",
];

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

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();

    if (!trimmed || sending) return;

    setError("");
    setQuestion("");

    const previousMessages = messages.slice(-10);

    const userMessage: TraceChatMessage = {
      role: "user",
      content: trimmed,
    };

    setMessages((current) => [...current, userMessage]);
    setSending(true);

    try {
      const response = await Api.traceChat(submissionId, {
        question: trimmed,
        history: previousMessages,
      });

      const assistantMessage: TraceChatMessage = {
        role: "assistant",
        content: response.answer,
      };

      setMessages((current) => [
        ...current,
        assistantMessage,
      ]);

      setLastNotice(response.analysis_notice || "");
      setLastModel(response.model || "");
    } catch (err) {
      setError(getApiError(err));

      // Keep the user's question visible. They can retry it.
      setQuestion(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(question);
  };

  const clearConversation = () => {
    if (sending) return;

    setMessages([]);
    setQuestion("");
    setError("");
    setLastNotice("");
    setLastModel("");
  };

  return (
    <div className="space-y-5">
      {/* Chat heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-indigo-500/10 p-2">
              <Sparkles size={20} className="text-indigo-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">
                TRACE AI Assistant
              </h3>
              <p className="text-xs text-slate-500">
                Ask questions about this submission's forensic evidence.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          disabled={sending || messages.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={14} />
          Clear conversation
        </button>
      </div>

      {/* Responsible-use notice */}
      <div className="flex gap-3 rounded-xl border border-indigo-400/15 bg-indigo-500/5 p-4">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-indigo-300"
        />
        <div>
          <p className="text-sm font-medium text-white">
            Evidence-grounded investigation
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            TRACE AI uses the recorded evidence for this submission to
            answer your questions. Its explanations are advisory.
            Verify important findings against the original evidence.
            Recorded activity alone does not establish AI authorship
            or academic misconduct.
          </p>
        </div>
      </div>

      {/* Conversation */}
      <div className="min-h-[360px] space-y-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4">
              <MessageSquare
                size={30}
                className="text-indigo-300"
              />
            </div>

            <h4 className="mt-4 text-lg font-semibold text-white">
              Start an investigation conversation
            </h4>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
              Ask TRACE AI to explain recorded insertions, document
              changes, writing activity, evidence references and
              investigation limitations.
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
                    {isUser ? (
                      <User size={17} />
                    ) : (
                      <Bot size={18} />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "rounded-tr-sm border border-indigo-400/20 bg-indigo-500/10"
                        : "rounded-tl-sm border border-slate-800 bg-slate-900"
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {isUser ? "You" : "TRACE AI"}
                      </span>
                    </div>

                    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                      {message.content}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-emerald-300">
                  <Bot size={18} />
                </div>

                <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Loader2
                      size={15}
                      className="animate-spin text-indigo-400"
                    />
                    TRACE AI is examining the evidence...
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-3">
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0 text-red-400"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-red-300">
              Message could not be sent
            </p>
            <p className="mt-1 break-words text-xs leading-5 text-slate-400">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2 transition focus-within:border-indigo-400/50">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey
              ) {
                event.preventDefault();
                if (!sending) void sendMessage(question);
              }
            }}
            rows={2}
            maxLength={4000}
            disabled={sending}
            placeholder="Ask TRACE AI about this submission..."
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
