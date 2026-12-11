import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Database,
  FlaskConical,
  GraduationCap,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { apiClient, getApiBaseUrl } from "../services/apiClient";

export const LoginPage: React.FC = () => {
  const { login, loginDemoRole, demoMode, toggleDemoMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiHealth, setApiHealth] = useState<{ ok: boolean; engine?: string } | null>(null);

  useEffect(() => {
    if (demoMode) {
      setApiHealth(null);
      return;
    }
    let mounted = true;
    apiClient
      .healthCheck()
      .then((res) => {
        if (mounted) setApiHealth({ ok: res.database_connected, engine: res.engine });
      })
      .catch(() => {
        if (mounted) setApiHealth({ ok: false });
      });
    return () => {
      mounted = false;
    };
  }, [demoMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-6 top-6 rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-xs transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Institutional Overview */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
            <GraduationCap className="h-4 w-4" />
            CampusCore Academic Suite
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Unified Academic, Assessment &amp; Campus Operations
          </h1>

          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Role-based institutional portal built on PostgreSQL across 20 relational modules — managing
            admissions, enrollments, timetables, attendance, examinations, fee ledgers, and library circulation.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Admin Portal</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Full institutional governance &amp; analytics</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Faculty Portal</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Assigned classes, attendance &amp; grading</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <GraduationCap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Student Portal</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Grades, attendance, fees &amp; library</p>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Sign in to CampusCore</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {demoMode ? "Local Demo Sandbox Active" : `API: ${getApiBaseUrl()}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  toggleDemoMode(!demoMode);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  demoMode
                    ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {demoMode ? <FlaskConical className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />}
                {demoMode ? "Demo Mode: ON" : "Switch to Demo Mode"}
              </button>
            </div>

            {!demoMode && apiHealth !== null && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  apiHealth.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                }`}
              >
                {apiHealth.ok ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Backend connected ({apiHealth.engine})</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      Backend API unreachable at {getApiBaseUrl()}. Start the Django server or enable Demo Mode.
                    </span>
                  </>
                )}
              </div>
            )}

            {demoMode && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">Demo Sandbox Mode</p>
                <p className="mt-1 leading-relaxed opacity-90">
                  Uses the seeded sample records from <code>student management.sql</code> locally in your browser.
                  Changes are NOT written to PostgreSQL. Pick a role below to explore immediately:
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => loginDemoRole("Admin")}
                    className="rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Demo Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => loginDemoRole("Faculty")}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    Demo Faculty
                  </button>
                  <button
                    type="button"
                    onClick={() => loginDemoRole("Student")}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    Demo Student
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Username or Email
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin or admin@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? "Signing in..." : demoMode ? "Sign In (Demo)" : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
