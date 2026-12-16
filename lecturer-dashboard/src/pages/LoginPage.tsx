
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";

import { login } from "../lib/api";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError(null);
    setLoading(true);

    try {
      await login(username.trim(), password);
      navigate("/");
    } catch {
      setError(
        "Unable to sign in. Check your credentials and make sure the server is running."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] py-3.5 pl-12 pr-12 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:ring-4 focus:ring-[var(--accent-soft)] disabled:opacity-60";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-primary)] px-4 py-10 text-[var(--text-primary)] transition-colors duration-200">

      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(128,128,128,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.5) 1px, transparent 1px)",
          backgroundSize: "45px 45px",
        }}
      />

      <div className="relative z-10 w-full max-w-md">

        {/* Brand identity */}
        <div className="mb-8 text-center">

          <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">
            <div className="absolute inset-2 rounded-full bg-indigo-500/20 blur-2xl" />

            <img
              src="/docusphere-logo.png"
              alt="DocuSphere logo"
              width={512}
              height={512}
              className="relative z-10 h-24 w-24 object-contain"
              draggable={false}
            />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-[var(--text-primary)]">Docu</span>
            <span className="text-indigo-500 dark:text-indigo-400">
              Sphere
            </span>
          </h1>

          <p className="mt-2 text-sm tracking-wide text-[var(--text-secondary)]">
            Academic Document Intelligence
          </p>

        </div>

        {/* Login card */}
        <div className="overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] shadow-2xl shadow-black/10 backdrop-blur-xl">

          <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400" />

          <div className="p-7 sm:p-9">

            {/* Welcome */}
            <div className="mb-8">

              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                <ShieldCheck size={22} />
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Sign in to access your lecturer workspace and manage academic submissions.
              </p>

            </div>

            {/* Login form */}
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Username
                </label>

                <div className="relative">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  />

                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    required
                    disabled={loading}
                    className={`${inputClass} pr-4`}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    disabled={loading}
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-sm text-rose-600 dark:text-rose-300"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || !username.trim() || !password}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign in to DocuSphere
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>

            </form>

            {/* TRACE AI */}
            <div className="mt-7 rounded-xl border border-indigo-500/15 bg-indigo-500/[0.06] p-4">
              <div className="flex items-center gap-3">

                
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
                  <img
                    src="/trace-logo.png"
                    alt="TRACE AI logo"
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                </div>


                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    TRACE AI
                  </p>

                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Document intelligence workspace
                  </p>
                </div>

              </div>
            </div>

          </div>
        </div>

        {/* Footer */}
        <footer className="mt-7 text-center">

          <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
            <ShieldCheck size={14} />
            Secure lecturer authentication
          </div>

          <p className="mt-3 text-xs text-[var(--text-muted)]">
            © {new Date().getFullYear()} DocuSphere. All rights reserved.
          </p>

        </footer>

      </div>
    </main>
  );
}
