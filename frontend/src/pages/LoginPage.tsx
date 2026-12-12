import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowRight,
  AlertCircle,
  Award,
  BarChart3,
  Building2,
  BookOpen,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  CreditCard,
  Database,
  FlaskConical,
  GraduationCap,
  Layers3,
  Library,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { apiClient, getApiBaseUrl } from "../services/apiClient";
import Carousel from "../components/ui/Carousel";
import LiquidChrome from "../components/ui/LiquidChrome";
import ShinyText from "../components/ui/ShinyText";
import TiltedCard, { TiltedCardLayer } from "../components/ui/TiltedCard";
import "./LoginPage.css";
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

const FEATURES = [
  { icon: UserPlus, title: "Student Registration & Admissions", description: "Keep applicant and student records organized from first enquiry through enrollment.", image: campusHeroImg },
  { icon: Building2, title: "Department Management", description: "Bring academic departments, programs, and institutional structure together.", image: eventsBannerImg },
  { icon: UserCheck, title: "Faculty Management", description: "Maintain faculty profiles, subject assignments, and teaching responsibilities.", image: techLabBannerImg },
  { icon: BookOpen, title: "Course & Subject Management", description: "Coordinate programs, subjects, semesters, and course allocations.", image: libraryBannerImg },
  { icon: ClipboardCheck, title: "Attendance Management", description: "Record attendance and follow participation across classes and subjects.", image: sportsBannerImg },
  { icon: Award, title: "Examination & Results", description: "Schedule assessments, enter marks, and keep results accessible.", image: eventsBannerImg },
  { icon: CreditCard, title: "Fees & Payment Management", description: "Track fee structures, payment records, and outstanding balances.", image: campusHeroImg },
  { icon: CalendarDays, title: "Timetable Management", description: "Plan class schedules and make weekly teaching plans easy to find.", image: techLabBannerImg },
  { icon: Library, title: "Library Management", description: "Manage book catalogues, circulation, and student borrowing records.", image: libraryBannerImg },
  { icon: BarChart3, title: "Reports & Analytics", description: "Use clear summaries to understand academic and administrative activity.", image: eventsBannerImg },
];

const PORTALS = [
  { role: "Admin", title: "Admin Portal", text: "Complete institutional management.", image: campusHeroImg, icon: ShieldCheck },
  { role: "Faculty", title: "Faculty Portal", text: "Attendance, classes and grading.", image: techLabBannerImg, icon: BookOpen },
  { role: "Student", title: "Student Portal", text: "Grades, attendance, fees and library.", image: libraryBannerImg, icon: GraduationCap },
];

const BENEFITS = [
  { icon: Database, title: "Centralized Student Records", text: "A dependable place for essential academic records." },
  { icon: Layers3, title: "Easy Academic Management", text: "Connect courses, subjects, schedules, and assessments." },
  { icon: ShieldCheck, title: "Secure Role-Based Access", text: "Give each campus role tools and access for its work." },
  { icon: Clock3, title: "Real-Time Information", text: "Keep updates available to the people who need them." },
  { icon: Mail, title: "Better Communication", text: "Share announcements and campus information in one system." },
  { icon: BarChart3, title: "Efficient Administration", text: "Reduce repetitive work with connected workflows." },
];

const INSTITUTION_CONTACT = {
  name: "Oxford University",
  person: "Vidisha",
  address: "Oxford, United Kingdom",
  phone: "[Add contact number]",
  email: "[Add email address]",
  hours: "Monday–Friday, 9 AM–5 PM",
};

const OXFORD_CAMPUS_IMAGE = "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Oxford_college_campus_%28Unsplash%29.jpg/1280px-Oxford_college_campus_%28Unsplash%29.jpg";

export const LoginPage: React.FC = () => {
  const { pathname } = useLocation();
  const isLoginRoute = pathname === "/login";
  const sectionHref = (section: string) => isLoginRoute ? `/#${section}` : `#${section}`;
  const { login, loginDemoRole, demoMode, toggleDemoMode } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiHealth, setApiHealth] = useState<{ ok: boolean; engine?: string } | null>(null);
  const [contactNotice, setContactNotice] = useState("");

  useEffect(() => {
    if (!isLoginRoute || demoMode) {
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
  }, [demoMode, isLoginRoute]);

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

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setContactNotice("This form is a preview. Add your institution email settings to receive enquiries.");
    e.currentTarget.reset();
  };

  return (
    <div className={`landing-page relative min-h-screen w-full overflow-x-hidden bg-[#100d0c] text-stone-100 scroll-smooth${isLoginRoute ? " login-route" : ""}`}>
      <div className="landing-liquid-bg pointer-events-none absolute left-0 right-0 top-[64px] z-0 h-[calc(100vh-64px)] overflow-hidden" aria-hidden="true">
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

      <header className="landing-nav sticky top-0 z-40 border-b border-white/10 bg-[#100d0c]/95 backdrop-blur-xl">
        <div className="landing-container flex min-h-16 items-center justify-between gap-4">
          <a href={sectionHref("home")} className="flex shrink-0 items-center gap-2.5" aria-label="CampusCore home">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-amber-100/15 bg-amber-100/10 text-amber-100"><GraduationCap className="h-5 w-5" /></span>
            <span><span className="block text-sm font-bold text-white">CampusCore</span><span className="block text-[9px] uppercase tracking-[0.2em] text-stone-400">Academic Suite</span></span>
          </a>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-stone-300 lg:flex">
            <a href={sectionHref("home")} className="landing-nav-link">Home</a><a href={sectionHref("about")} className="landing-nav-link">About</a><a href={sectionHref("features")} className="landing-nav-link">Features</a><a href={sectionHref("portals")} className="landing-nav-link">Portals</a><a href={sectionHref("contact")} className="landing-nav-link">Contact Us</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <a href="/login" className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2.5 text-sm font-bold text-[#211710] transition hover:bg-white">Login <ArrowRight className="h-4 w-4" /></a>
          </div>
        </div>
        <nav aria-label="Mobile navigation" className="landing-container flex min-h-9 flex-wrap gap-x-5 gap-y-2 border-t border-white/[0.06] py-2 text-xs font-semibold text-stone-300 lg:hidden">
          <a href={sectionHref("home")} className="landing-nav-link">Home</a><a href={sectionHref("about")} className="landing-nav-link">About</a><a href={sectionHref("features")} className="landing-nav-link">Features</a><a href={sectionHref("portals")} className="landing-nav-link">Portals</a><a href={sectionHref("contact")} className="landing-nav-link">Contact</a>
        </nav>
      </header>

      <main>
      <section id="home" className="landing-hero relative z-10 scroll-mt-20">
      <div className="landing-container grid w-full grid-cols-1 items-center gap-6 py-6 sm:py-8 lg:grid-cols-[1.08fr_.92fr] lg:gap-7 xl:gap-9">
        {/* Left Institutional Overview */}
        <div className="flex min-w-0 flex-col justify-center space-y-4 px-1 py-3 lg:py-5">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur-md">
            <GraduationCap className="h-4 w-4 text-zinc-300" />
            CampusCore Academic Suite
          </div>

          <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
            <ShinyText
              text="Smart Campus. Smarter Management."
              color="#b5b5b5"
              shineColor="#ffffff"
              speed={2}
              shineWidth={40}
              softness={0.8}
              trigger="loop"
            />
          </h1>

          <p className="max-w-2xl text-base leading-7 text-stone-300 sm:text-lg">CampusCore brings student records, academics, attendance, examinations, fees, and campus operations into one clear Student Management System.</p>

          <div className="landing-hero-image relative overflow-hidden rounded-[24px] border border-white/10 shadow-2xl">
            <img src={campusHeroImg} alt="University campus buildings surrounded by green space" className="h-52 w-full object-cover sm:h-64" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/5" />
            <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">A more connected campus experience</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/login" className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-5 py-3 text-sm font-bold text-[#211710] transition hover:-translate-y-0.5 hover:bg-white">Access your portal <ArrowRight className="h-4 w-4" /></a>
            <a href={sectionHref("features")} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-amber-100/50 hover:bg-white/[0.05]">Explore features</a>
          </div>
        </div>

        {isLoginRoute && (
        <div id="login" className="landing-login-wrap scroll-mt-24 flex items-center justify-center border-t border-white/10 py-6 lg:border-l lg:border-t-0 lg:py-8 lg:pl-8">
          <div className="w-full max-w-xl rounded-[26px] border border-white/10 bg-[#171311]/95 p-5 shadow-2xl backdrop-blur-xl sm:p-7">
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
                    className="rounded-lg bg-amber-100 px-3 py-2 font-semibold text-[#211710] transition hover:bg-white"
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
                    className="w-full rounded-xl border border-amber-100/20 bg-black/20 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition focus:border-amber-100/60 focus:bg-black/30 focus:ring-2 focus:ring-amber-100/10"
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
                    className="w-full rounded-xl border border-amber-100/20 bg-black/20 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition focus:border-amber-100/60 focus:bg-black/30 focus:ring-2 focus:ring-amber-100/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-amber-100 py-2.5 text-sm font-semibold text-[#211710] shadow-sm transition hover:bg-white disabled:opacity-60"
              >
                {submitting ? "Signing in..." : demoMode ? "Sign In (Demo)" : "Sign In"}
              </button>
            </form>
          </div>
        </div>
        )}
      </div>
      </section>

      <section id="about" className="landing-section scroll-mt-20">
        <div className="landing-container grid items-center gap-6 py-10 sm:py-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-8 lg:py-14">
          <div>
            <SectionEyebrow>About our system</SectionEyebrow>
            <h2 className="landing-heading mt-3">One connected system for the whole campus.</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-stone-300 sm:text-base">CampusCore brings academic and administrative activities into one Student Management System. From admissions and student records to attendance, results, fees, timetables, and library circulation, teams can manage everyday campus work in a shared workspace.</p>
            <div className="mt-6 flex flex-wrap gap-2">{["Admissions", "Academics", "Assessment", "Campus Services"].map((item) => <span key={item} className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs font-medium text-stone-300">{item}</span>)}</div>
          </div>
          <div className="landing-carousel-wrap rounded-[24px] border border-white/10 bg-white/[0.035] p-3 shadow-2xl sm:p-4">
            <Carousel items={CAMPUS_CAROUSEL_ITEMS} baseWidth="100%" aspectRatio={1.6} effect="tilt" indicator="bars" frame arrows loop autoplay autoplayDelay={4200} pauseOnHover theme="dark" />
          </div>
        </div>
      </section>

      <section id="features" className="landing-section scroll-mt-20 border-y border-white/[0.06] bg-white/[0.018]">
        <div className="landing-container py-10 sm:py-12 lg:py-14">
          <SectionEyebrow>Our features</SectionEyebrow>
          <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><h2 className="landing-heading max-w-2xl">The essential tools for a well-run institution.</h2><p className="max-w-md text-sm leading-6 text-stone-400">Keep core academic and administrative workflows easy to reach, understand, and manage.</p></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {FEATURES.map((feature, index) => { const Icon = feature.icon; return (
              <article key={feature.title} className="landing-feature-card group overflow-hidden rounded-2xl border border-white/10 bg-[#191512] transition duration-300 hover:-translate-y-1 hover:border-amber-100/25 hover:shadow-xl hover:shadow-black/20">
                <div className="relative h-28 overflow-hidden"><img src={feature.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#171311] via-black/10 to-black/10" /><span className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-black/35 text-amber-100 backdrop-blur"><Icon className="h-4 w-4" /></span><span className="absolute right-3 top-3 text-[10px] font-bold tracking-[0.15em] text-white/65">{String(index + 1).padStart(2, "0")}</span></div>
                <div className="px-4 pb-4 pt-2"><h3 className="text-sm font-semibold leading-snug text-white">{feature.title}</h3><p className="mt-2 text-xs leading-5 text-stone-400">{feature.description}</p></div>
              </article>
            ); })}
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-container py-10 sm:py-12 lg:py-14">
          <SectionEyebrow>How it works</SectionEyebrow><h2 className="landing-heading mt-3 max-w-2xl">From sign-in to a clearer view of campus.</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              { number: "01", title: "Login to your portal", text: "Choose your role and securely enter the workspace designed for you." },
              { number: "02", title: "Access academic information", text: "Find academic, administrative, and campus details in one place." },
              { number: "03", title: "Manage and track", text: "Use a focused dashboard to keep everyday work moving forward." },
            ].map((step) => <article key={step.number} className="landing-step-card relative rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.015] p-6"><span className="text-xs font-bold tracking-[0.2em] text-amber-100">STEP {step.number}</span><h3 className="mt-5 text-lg font-semibold text-white">{step.title}</h3><p className="mt-2 text-sm leading-6 text-stone-400">{step.text}</p><ArrowRight className="absolute right-6 top-6 h-4 w-4 text-amber-100/55" /></article>)}
          </div>
        </div>
      </section>

      <section id="portals" className="landing-section scroll-mt-20 border-y border-white/[0.06] bg-[#171311]">
        <div className="landing-container py-10 sm:py-12 lg:py-14">
          <SectionEyebrow>Our portals</SectionEyebrow><div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><h2 className="landing-heading max-w-2xl">The right tools for every campus role.</h2><a href="/login" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-amber-100 hover:text-white">Sign in to continue <ArrowRight className="h-4 w-4" /></a></div>
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PORTALS.map((portal, index) => { const Icon = portal.icon; return (
              <TiltedCard key={portal.role} imageSrc={portal.image} altText={`${portal.title} campus portal`} captionText={portal.title} containerHeight="290px" imageHeight="290px" imageWidth="100%" rotateAmplitude={7} scaleOnHover={1.025} glare={0.24} shadow={0.42} introDelay={index * 120} gyroscope={false} showTooltip={false} className="landing-portal-card">
                <TiltedCardLayer depth={20}><div className="flex h-full w-full flex-col justify-end bg-gradient-to-t from-black/90 via-black/30 to-transparent p-5 sm:p-6"><Icon className="mb-3 h-5 w-5 text-amber-100" /><h3 className="text-xl font-bold text-white">{portal.title}</h3><p className="mt-1 text-sm text-white/75">{portal.text}</p><a href="/login" className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-black/20 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15">Access portal <ArrowRight className="h-3.5 w-3.5" /></a></div></TiltedCardLayer>
              </TiltedCard>
            ); })}
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-container grid items-center gap-6 py-10 sm:py-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-8 lg:py-14">
          <div className="relative min-h-[280px] overflow-hidden rounded-[24px] border border-white/10"><img src={sportsBannerImg} alt="Students taking part in campus activities" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/5" /><div className="absolute bottom-5 left-5 right-5"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-100">Why choose CampusCore?</p><p className="mt-2 max-w-md text-xl font-semibold leading-snug text-white">Make campus information easier to find and everyday administration easier to manage.</p></div></div>
          <div><SectionEyebrow>Why choose CampusCore?</SectionEyebrow><h2 className="landing-heading mt-3">A more connected campus experience.</h2><div className="mt-7 grid gap-x-5 gap-y-6 sm:grid-cols-2">{BENEFITS.map((benefit) => { const Icon = benefit.icon; return <div key={benefit.title} className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-100/10 bg-amber-100/[0.07] text-amber-100"><Icon className="h-4 w-4" /></span><div><h3 className="text-sm font-semibold text-white">{benefit.title}</h3><p className="mt-1 text-xs leading-5 text-stone-400">{benefit.text}</p></div></div>; })}</div></div>
        </div>
      </section>

      <section id="contact" className="landing-section scroll-mt-20 border-y border-white/[0.06] bg-white/[0.018]">
        <div className="landing-container py-10 sm:py-12 lg:py-14">
          <SectionEyebrow>Contact us</SectionEyebrow><h2 className="landing-heading mt-3">Let's connect with Oxford.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-stone-400">Our team is here to help with your questions and enquiries.</p>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.05fr_.95fr]">
            <div className="grid gap-4">
              <figure className="landing-oxford-image relative min-h-56 overflow-hidden rounded-2xl border border-white/10 sm:min-h-72">
                <img src={OXFORD_CAMPUS_IMAGE} alt="Historic college buildings at the University of Oxford" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#100d0c]/90 via-[#100d0c]/10 to-transparent" />
                <figcaption className="absolute bottom-4 left-5 right-5"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-100">Oxford, United Kingdom</p><p className="mt-1 text-lg font-semibold text-white">A historic place to learn and connect</p></figcaption>
              </figure>
              <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Building2, label: "Institution", value: INSTITUTION_CONTACT.name },
                { icon: User, label: "Contact person", value: INSTITUTION_CONTACT.person },
                { icon: MapPin, label: "Address", value: INSTITUTION_CONTACT.address },
                { icon: Phone, label: "Contact number", value: INSTITUTION_CONTACT.phone },
                { icon: Mail, label: "Email address", value: INSTITUTION_CONTACT.email },
                { icon: Clock3, label: "Office hours", value: INSTITUTION_CONTACT.hours },
              ].map((detail) => { const Icon = detail.icon; return <div key={detail.label} className="flex gap-3 rounded-2xl border border-white/10 bg-[#171311] p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100/[0.07] text-amber-100"><Icon className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-stone-500">{detail.label}</p><p className="mt-1 break-words text-xs font-medium text-stone-200">{detail.value}</p></div></div>; })}
              </div>
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#171311]">
                <iframe title="Map showing Oxford, United Kingdom" src="https://www.openstreetmap.org/export/embed.html?bbox=-1.2700%2C51.7440%2C-1.2400%2C51.7640&layer=mapnik&marker=51.7520%2C-1.2577" className="landing-map-frame h-56 w-full border-0" loading="lazy" />
                <a className="block px-4 py-3 text-xs font-medium text-amber-100 hover:text-white" href="https://www.openstreetmap.org/?mlat=51.7520&mlon=-1.2577#map=15/51.7520/-1.2577" target="_blank" rel="noreferrer">View Oxford on OpenStreetMap <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></a>
              </div>
            </div>
            <form onSubmit={handleContactSubmit} className="rounded-2xl border border-white/10 bg-[#171311] p-5 sm:p-7">
              <h3 className="text-lg font-semibold text-white">Send an enquiry</h3><p className="mt-1 text-xs text-stone-400">Complete these fields to preview the contact form.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2"><ContactInput label="Name" name="name" placeholder="Your name" /><ContactInput label="Email" name="email" type="email" placeholder="you@example.com" /><div className="sm:col-span-2"><ContactInput label="Subject" name="subject" placeholder="How can we help?" /></div><div className="sm:col-span-2"><label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-stone-300">Message</label><textarea id="contact-message" name="message" rows={4} required placeholder="Write your message" className="landing-input w-full resize-y rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none placeholder:text-stone-600 focus:border-amber-100/50" /></div></div>
              {contactNotice && <p role="status" className="mt-4 rounded-xl border border-amber-100/15 bg-amber-100/[0.06] px-3.5 py-3 text-xs leading-5 text-amber-100">{contactNotice}</p>}
              <button type="submit" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-100 px-5 py-3 text-sm font-bold text-[#211710] transition hover:bg-white">Send enquiry <ArrowRight className="h-4 w-4" /></button>
            </form>
          </div>
        </div>
      </section>
      </main>

      <footer className="landing-footer bg-[#0b0908]">
        <div className="landing-container grid gap-7 py-9 md:grid-cols-[1.25fr_.75fr_1fr_1fr]">
          <div><a href={sectionHref("home")} className="flex w-fit items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100/10 text-amber-100"><GraduationCap className="h-5 w-5" /></span><span className="text-base font-bold text-white">CampusCore</span></a><p className="mt-4 max-w-xs text-xs leading-6 text-stone-400">A connected Student Management System for academic and administrative campus workflows.</p></div>
          <div><h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white">Quick links</h3><div className="mt-4 grid gap-2.5 text-xs text-stone-400"><a className="landing-footer-link" href={sectionHref("about")}>About</a><a className="landing-footer-link" href={sectionHref("features")}>Features</a><a className="landing-footer-link" href={sectionHref("portals")}>Portals</a><a className="landing-footer-link" href={sectionHref("contact")}>Contact</a><a className="landing-footer-link" href="/login">Login</a></div></div>
          <div><h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white">Our services</h3><div className="mt-4 grid gap-2.5 text-xs text-stone-400"><span>Student records &amp; admissions</span><span>Academic management</span><span>Attendance &amp; examinations</span><span>Fees, timetable &amp; library</span></div></div>
          <div><h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white">Institution contact</h3><div className="mt-4 grid gap-2.5 text-xs leading-5 text-stone-400"><span>{INSTITUTION_CONTACT.name}</span><span>{INSTITUTION_CONTACT.address}</span><span>{INSTITUTION_CONTACT.phone}</span><span>{INSTITUTION_CONTACT.email}</span></div></div>
        </div>
        <div className="border-t border-white/[0.07] px-4 py-4 text-center text-[11px] text-stone-500">Copyright {new Date().getFullYear()} CampusCore | Student Management System</div>
      </footer>
    </div>
  );
};

const SectionEyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-100/75">{children}</p>
);

const ContactInput: React.FC<{ label: string; name: string; placeholder: string; type?: string }> = ({ label, name, placeholder, type = "text" }) => (
  <div>
    <label htmlFor={`contact-${name}`} className="mb-1.5 block text-xs font-semibold text-stone-300">{label}</label>
    <input id={`contact-${name}`} name={name} type={type} required placeholder={placeholder} className="landing-input w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none placeholder:text-stone-600 focus:border-amber-100/50" />
  </div>
);



