
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Moon,
  Monitor,
  Palette,
  Play,
  Shield,
  Sparkles,
  Sun,
  User,
  Volume2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import DashboardLayout from "../components/DashboardLayout";
import { useTheme, type Theme } from "../context/ThemeContext";
import { currentUser } from "../lib/api";

const TRACE_VOICE_STORAGE_KEY = "docusphere_trace_voice";

type SettingsTab = "appearance" | "profile" | "security" | "ai";

const tabs: {
  id: SettingsTab;
  label: string;
  icon: typeof Sun;
}[] = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Shield },
  { id: "ai", label: "TRACE AI", icon: Sparkles },
];

const themeOptions: {
  value: Theme;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Bright appearance",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Dark workspace",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follow device",
    icon: Monitor,
  },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const user = currentUser();

  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");

  const [availableVoices, setAvailableVoices] = useState<
    SpeechSynthesisVoice[]
  >([]);

  const [selectedVoice, setSelectedVoice] = useState(() => {
    try {
      return localStorage.getItem(TRACE_VOICE_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [voiceStatus, setVoiceStatus] = useState("");

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setVoiceStatus("Speech synthesis is not supported by this browser.");
      return;
    }

    const synthesis = window.speechSynthesis;

    const loadVoices = () => {
      const voices = synthesis.getVoices();

      if (!voices.length) return;

      setAvailableVoices(voices);

      setSelectedVoice((current) => {
        const savedVoice =
          current || localStorage.getItem(TRACE_VOICE_STORAGE_KEY) || "";

        if (voices.some((voice) => voice.voiceURI === savedVoice)) {
          return savedVoice;
        }

        const defaultVoice =
          voices.find((voice) => voice.lang.toLowerCase() === "en-us") ||
          voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ||
          voices[0];

        localStorage.setItem(
          TRACE_VOICE_STORAGE_KEY,
          defaultVoice.voiceURI
        );

        return defaultVoice.voiceURI;
      });

      setVoiceStatus("");
    };

    loadVoices();
    synthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      synthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const handleVoiceChange = (voiceURI: string) => {
    setSelectedVoice(voiceURI);
    localStorage.setItem(TRACE_VOICE_STORAGE_KEY, voiceURI);
    setVoiceStatus("Voice preference saved.");
  };

  const testSelectedVoice = () => {
    if (!("speechSynthesis" in window)) {
      setVoiceStatus("Speech output is unavailable.");
      return;
    }

    const voice = availableVoices.find(
      (item) => item.voiceURI === selectedVoice
    );

    if (!voice) {
      setVoiceStatus("Please select an available voice first.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      "Hello. This is a preview of your selected TRACE AI voice."
    );

    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setVoiceStatus("Playing voice preview...");
    };

    utterance.onend = () => {
      setVoiceStatus("Voice preview completed.");
    };

    utterance.onerror = () => {
      setVoiceStatus("Could not play the selected voice.");
    };

    window.speechSynthesis.speak(utterance);
  };

  const SectionHeading = ({
    icon: Icon,
    title,
    description,
  }: {
    icon: typeof Sun;
    title: string;
    description: string;
  }) => (
    <div className="mb-5 flex items-center gap-3">
      <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-400">
        <Icon size={20} />
      </div>
      <div>
        <h2 className="font-semibold text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
    </div>
  );

  return (
    <DashboardLayout title="Settings">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Compact page heading */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <button
              onClick={() => navigate("/")}
              className="mb-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={14} />
              Back to assignments
            </button>

            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Settings
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Manage your preferences and account.
            </p>
          </div>
        </div>

        {/* Horizontal tabs */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={active}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-500/10 text-indigo-400"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Appearance */}
        {activeTab === "appearance" && (
          <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 sm:p-6">
            <SectionHeading
              icon={Palette}
              title="Appearance"
              description="Choose how DocuSphere looks on your device."
            />

            <div className="grid gap-3 sm:grid-cols-3">
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const selected = theme === option.value;

                return (
                  <button
                    key={option.value}
                    onClick={() => setTheme(option.value)}
                    aria-pressed={selected}
                    className={`relative rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-[var(--border-primary)] hover:border-indigo-400/50 hover:bg-[var(--bg-tertiary)]"
                    }`}
                  >
                    {selected && (
                      <Check
                        size={16}
                        className="absolute right-3 top-3 text-indigo-400"
                      />
                    )}

                    <Icon
                      size={21}
                      className={
                        selected
                          ? "text-indigo-400"
                          : "text-[var(--text-secondary)]"
                      }
                    />

                    <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      {option.label}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-[var(--bg-tertiary)] px-4 py-3">
              <span className="text-sm text-[var(--text-secondary)]">
                Active appearance
              </span>
              <span className="text-sm font-semibold capitalize text-[var(--text-primary)]">
                {resolvedTheme}
              </span>
            </div>
          </section>
        )}

        {/* Profile */}
        {activeTab === "profile" && (
          <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 sm:p-6">
            <SectionHeading
              icon={User}
              title="Profile information"
              description="Information associated with your account."
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Username", value: user?.username },
                { label: "First name", value: user?.first_name },
                { label: "Last name", value: user?.last_name },
                { label: "Email address", value: user?.email },
                { label: "Account role", value: user?.role },
              ].map((field) => (
                <div
                  key={field.label}
                  className="rounded-lg border border-[var(--border-primary)] px-4 py-3"
                >
                  <p className="text-xs text-[var(--text-muted)]">
                    {field.label}
                  </p>
                  <p className="mt-1 break-words text-sm font-medium text-[var(--text-primary)]">
                    {field.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Security */}
        {activeTab === "security" && (
          <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 sm:p-6">
            <SectionHeading
              icon={Shield}
              title="Security"
              description="Password and account protection."
            />

            <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-4">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Password management
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                Secure password changes are not yet connected to the backend.
              </p>
            </div>
          </section>
        )}

        {/* TRACE AI */}
        {activeTab === "ai" && (
          <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 sm:p-6">
            <SectionHeading
              icon={Sparkles}
              title="TRACE AI"
              description="Configure the voice used for spoken responses."
            />

            <div className="max-w-xl space-y-4">
              <div>
                <label
                  htmlFor="trace-voice"
                  className="mb-2 block text-sm font-medium text-[var(--text-primary)]"
                >
                  Assistant voice
                </label>

                <div className="relative">
                  <select
                    id="trace-voice"
                    value={selectedVoice}
                    onChange={(event) =>
                      handleVoiceChange(event.target.value)
                    }
                    disabled={availableVoices.length === 0}
                    className="w-full appearance-none rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-3 py-3 pr-10 text-sm text-[var(--text-primary)] outline-none transition focus:border-indigo-500 disabled:opacity-50"
                  >
                    {availableVoices.length === 0 ? (
                      <option value="">Loading available voices...</option>
                    ) : (
                      availableVoices.map((voice) => (
                        <option
                          key={voice.voiceURI}
                          value={voice.voiceURI}
                        >
                          {voice.name} ({voice.lang})
                          {voice.default ? " — Default" : ""}
                        </option>
                      ))
                    )}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={testSelectedVoice}
                  disabled={!selectedVoice || availableVoices.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play size={15} />
                  Test voice
                </button>

                {voiceStatus && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    {voiceStatus}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2 border-t border-[var(--border-primary)] pt-4">
                <Volume2
                  size={17}
                  className="mt-0.5 shrink-0 text-indigo-400"
                />
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                  Your voice preference is saved in this browser. You can
                  switch spoken responses on or off inside the TRACE AI chat.
                </p>
              </div>
            </div>
          </section>
        )}

        <footer className="border-t border-[var(--border-primary)] pt-4 text-xs text-[var(--text-muted)]">
          DocuSphere Settings
        </footer>
      </div>
    </DashboardLayout>
  );
}
