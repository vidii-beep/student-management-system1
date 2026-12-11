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
import Carousel from "../components/ui/Carousel";
import LiquidChrome from "../components/ui/LiquidChrome";
import ShinyText from "../components/ui/ShinyText";
import TiltedCard, { TiltedCardLayer } from "../components/ui/TiltedCard";
import campusHeroImg from "../assets/images/campus-hero.jpg";
import eventsBannerImg from "../assets/images/events-banner.jpg";
import libraryBannerImg from "../assets/images/library-banner.jpg";
import sportsBannerImg from "../assets/images/sports-banner.jpg";
import techLabBannerImg from "../assets/images/tech-lab-banner.jpg";

const CAMPUS_CAROUSEL_ITEMS = [
  {
    id: "campus",
    title: "Digital Campus Hub",
    description: "20 integrated relational modules across admissions, academics, and finance.",
    image: campusHeroImg,
    alt: "Contemporary university campus courtyard at golden hour",
  },
  {
    id: "library",
    title: "Academic Resource Center",
    description: "Catalog inventory, circulation tracking, and student borrowing records.",
    image: libraryBannerImg,
    alt: "Symmetrical university library interior",
  },
  {
    id: "events",
    title: "Campus Life & Symposiums",
    description: "Institutional events, workshops, announcements, and academic calendars.",
    image: eventsBannerImg,
    alt: "University auditorium during an academic symposium",
  },
  {
    id: "sports",
    title: "Campus Sports & Wellness",
    description: "Find your team, build skills, and celebrate every win on campus.",
    image: sportsBannerImg,
    alt: "Students taking part in campus sports",
  },
  {
    id: "innovation",
    title: "Technology & Innovation Labs",
    description: "Explore hands-on learning, research, and student-led innovation.",
    image: techLabBannerImg,
    alt: "Modern university technology lab",
  },
];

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
    <div className="relative min-h-screen w-full overflow-hidden bg-black">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <LiquidChrome
          color="#502e2e"
          speed={0.21}
          amplitude={0.32}
          detail={4}
          thickness={0.85}
          interactive={true}
          frequencyY={3.3}
          roughness={0.52}
          exposure={0.75}
          rippleSize={0.9}
          tilt={0.75}
        />
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-5 top-5 z-20 rounded-xl border border-white/15 bg-black/75 p-2.5 text-zinc-200 shadow-xs backdrop-blur-md transition hover:bg-zinc-900 sm:right-7 sm:top-7"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="relative z-10 grid min-h-screen w-full grid-cols-1 lg:grid-cols-[1.08fr_.92fr]">
        {/* Left Institutional Overview */}
        <div className="flex flex-col justify-center space-y-6 px-5 py-12 sm:px-10 lg:px-[6vw] lg:py-10">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur-md">
            <GraduationCap className="h-4 w-4 text-zinc-300" />
            CampusCore Academic Suite
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            <ShinyText
              text="Unified Academic, Assessment & Campus Operations"
              color="#b5b5b5"
              shineColor="#ffffff"
              speed={2}
              shineWidth={40}
              softness={0.8}
              trigger="loop"
            />
          </h1>

          <p className="text-base leading-relaxed text-zinc-300 drop-shadow-xs">
            Role-based institutional portal built on PostgreSQL across 20 relational modules — managing
            admissions, enrollments, timetables, attendance, examinations, fee ledgers, and library circulation.
          </p>

          <Carousel
            items={CAMPUS_CAROUSEL_ITEMS}
            baseWidth="100%"
            aspectRatio={2.15}
            effect="tilt"
            indicator="bars"
            frame={true}
            arrows={true}
            loop={true}
            autoplay={true}
            autoplayDelay={4000}
            pauseOnHover={true}
            theme={theme}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <TiltedCard
              imageSrc={campusHeroImg}
              altText="Campus buildings for the administrator portal"
              captionText="Admin Portal"
              containerHeight="136px"
              imageHeight="136px"
              imageWidth="100%"
              rotateAmplitude={8}
              scaleOnHover={1.035}
              glare={0.28}
              shadow={0.42}
              introDelay={0}
              gyroscope={false}
              showTooltip={false}
              className="portal-tilt-card"
            >
              <TiltedCardLayer depth={22}>
                <div className="flex h-full w-full flex-col justify-end bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3.5">
                  <ShieldCheck className="mb-1.5 h-4 w-4 text-white" />
                  <p className="text-sm font-semibold text-white">Admin Portal</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-200">Full institutional governance &amp; analytics</p>
                </div>
              </TiltedCardLayer>
            </TiltedCard>
            <TiltedCard
              imageSrc={techLabBannerImg}
              altText="Technology lab for faculty teaching"
              captionText="Faculty Portal"
              containerHeight="136px"
              imageHeight="136px"
              imageWidth="100%"
              rotateAmplitude={8}
              scaleOnHover={1.035}
              glare={0.28}
              shadow={0.42}
              introDelay={110}
              gyroscope={false}
              showTooltip={false}
              className="portal-tilt-card"
            >
              <TiltedCardLayer depth={22}>
                <div className="flex h-full w-full flex-col justify-end bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3.5">
                  <BookOpen className="mb-1.5 h-4 w-4 text-white" />
                  <p className="text-sm font-semibold text-white">Faculty Portal</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-200">Assigned classes, attendance &amp; grading</p>
                </div>
              </TiltedCardLayer>
            </TiltedCard>
            <TiltedCard
              imageSrc={libraryBannerImg}
              altText="University library for students"
              captionText="Student Portal"
              containerHeight="136px"
              imageHeight="136px"
              imageWidth="100%"
              rotateAmplitude={8}
              scaleOnHover={1.035}
              glare={0.28}
              shadow={0.42}
              introDelay={220}
              gyroscope={false}
              showTooltip={false}
              className="portal-tilt-card"
            >
              <TiltedCardLayer depth={22}>
                <div className="flex h-full w-full flex-col justify-end bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3.5">
                  <GraduationCap className="mb-1.5 h-4 w-4 text-white" />
                  <p className="text-sm font-semibold text-white">Student Portal</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-200">Grades, attendance, fees &amp; library</p>
                </div>
              </TiltedCardLayer>
            </TiltedCard>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="flex items-center justify-center border-t border-white/10 px-5 py-10 sm:px-10 lg:border-l lg:border-t-0 lg:px-[5vw] lg:py-16">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-7 dark:border-zinc-800 dark:bg-black/85">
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
                className="w-full rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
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
