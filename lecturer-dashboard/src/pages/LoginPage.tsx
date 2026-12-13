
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
  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [username, setUsername] = useState("lecturer1");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // --------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------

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

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070B14] px-4 py-10 text-white">

      {/* ==============================================
          BACKGROUND EFFECTS
      ============================================== */}

      {/* Ambient lighting */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />

      {/* Background grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "45px 45px",
        }}
      />

      {/* ==============================================
          MAIN CONTENT
      ============================================== */}

      <div className="relative z-10 w-full max-w-md">

        {/* ============================================
            BRAND IDENTITY
        ============================================ */}

        <div className="mb-8 text-center">

          {/* Logo */}
          <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">

            <div className="absolute inset-2 rounded-full bg-indigo-500/20 blur-2xl" />

            <img
              src="/docusphere-logo.png"
              alt="DocuSphere logo"
              width={512}
              height={512}
              className="relative z-10 h-24 w-24 object-contain"
              style={{ imageRendering: "auto" }}
              draggable={false}
            />

          </div>

          {/* Brand name */}
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-white">Docu</span>
            <span className="text-indigo-400">Sphere</span>
          </h1>

          {/* Tagline */}
          <p className="mt-2 text-sm tracking-wide text-slate-400">
            Academic Document Intelligence
          </p>

        </div>

        {/* ============================================
            LOGIN CARD
        ============================================ */}

        <div className="overflow-hidden rounded-3xl border border-white/[0.09] bg-[#101725]/95 shadow-2xl shadow-black/40 backdrop-blur-xl">

          {/* Top accent */}
          <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400" />

          <div className="p-7 sm:p-9">

            {/* ========================================
                WELCOME SECTION
            ======================================== */}

            <div className="mb-8">

              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                <ShieldCheck size={22} />
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Sign in to access your lecturer workspace and manage academic submissions.
              </p>

            </div>

            {/* ========================================
                LOGIN FORM
            ======================================== */}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Username field */}
              <div>

                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Username
                </label>

                <div className="relative">

                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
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
                    className="w-full rounded-xl border border-white/10 bg-[#080E19] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
                  />

                </div>
              </div>

              {/* Password field */}
              <div>

                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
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
                    className="w-full rounded-xl border border-white/10 bg-[#080E19] py-3.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
                  />

                  {/* Show / hide password */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>

                </div>
              </div>

              {/* ======================================
                  ERROR MESSAGE
              ====================================== */}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-sm text-rose-300"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />

                  <p>{error}</p>
                </div>
              )}

              {/* ======================================
                  SUBMIT BUTTON
              ====================================== */}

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

            {/* ========================================
                TRACE AI BRANDING
            ======================================== */}

            <div className="mt-7 rounded-xl border border-indigo-500/15 bg-indigo-500/[0.06] p-4">

              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                  <Sparkles size={17} />
                </div>

                <div>

                  <p className="text-xs font-semibold text-indigo-300">
                    TRACE AI
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Document intelligence workspace
                  </p>

                </div>

              </div>

            </div>

          </div>
        </div>

        {/* ============================================
            FOOTER
        ============================================ */}

        <footer className="mt-7 text-center">

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={14} />
            Secure lecturer authentication
          </div>

          <p className="mt-3 text-xs text-slate-600">
            © {new Date().getFullYear()} DocuSphere. All rights reserved.
          </p>

        </footer>

      </div>
    </main>
  );
}
