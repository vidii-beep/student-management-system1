import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Award,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  ChevronDown,
  Database,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  RotateCcw,
  Shield,
  UserCheck,
  Users,
  WalletCards,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { resetDemoDb } from "../../services/demoStore";
import { UserRole } from "../../types/models";
import AnimatedContent from "../ui/AnimatedContent";
import ShinyText from "../ui/ShinyText";
import StaggeredMenu from "../ui/StaggeredMenu";
import { StatusBadge } from "../ui/StatusBadge";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Overview" },
  { to: "/students", label: "Students", icon: <GraduationCap className="h-4 w-4" />, roles: ["Admin", "Faculty"], section: "Directory" },
  { to: "/faculty", label: "Faculty", icon: <UserCheck className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Directory" },
  { to: "/departments", label: "Departments", icon: <Building2 className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Academics" },
  { to: "/courses", label: "Courses & Subjects", icon: <BookOpen className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Academics" },
  { to: "/academic-calendar", label: "Years & Semesters", icon: <Layers className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Academics" },
  { to: "/enrollments", label: "Enrollments & Assignments", icon: <Users className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Academics" },
  { to: "/timetable", label: "Timetable", icon: <CalendarClock className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Academics" },
  { to: "/attendance", label: "Attendance", icon: <ClipboardCheck className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Assessment" },
  { to: "/examinations", label: "Exams & Marks", icon: <Award className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Assessment" },
  { to: "/library", label: "Library", icon: <BookMarked className="h-4 w-4" />, roles: ["Admin", "Student", "Faculty"], section: "Campus" },
  { to: "/announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Campus" },
  { to: "/events", label: "Academic Calendar & Events", icon: <Calendar className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Campus" },
  { to: "/fees", label: "Fees & Payments", icon: <WalletCards className="h-4 w-4" />, roles: ["Admin", "Student"], section: "Finance" },
  { to: "/users", label: "Users & Roles", icon: <Shield className="h-4 w-4" />, roles: ["Admin"], section: "Administration" },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, demoMode, toggleDemoMode, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const sections = Array.from(new Set(visibleItems.map((i) => i.section)));
  const activeItem = visibleItems.find((i) => i.to === location.pathname) || visibleItems[0];
  const displayName = user.student_name || user.faculty_name || user.username;
  const initials = displayName.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
  const staggeredMenuItems = visibleItems.map((item) => ({
    label: item.label,
    ariaLabel: `Go to ${item.label}`,
    link: item.to,
  }));

  const handleResetDemo = () => {
    resetDemoDb();
    showToast("Demo database reset to initial SQL sample data.", "info");
    window.location.reload();
  };

  const renderNavLinks = () => (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4">
      {sections.map((sec) => (
        <div key={sec}>
          <button type="button" onClick={() => setCollapsedSections((state) => ({ ...state, [sec]: !state[sec] }))}
            className="mb-1.5 flex w-full items-center justify-between px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/55 transition hover:text-amber-100">
            <span>{sec}</span><ChevronDown className={`h-3.5 w-3.5 transition-transform ${collapsedSections[sec] ? "-rotate-90" : ""}`} />
          </button>
          <div className={`nav-section-links ${collapsedSections[sec] ? "is-collapsed" : ""}`} aria-hidden={Boolean(collapsedSections[sec])} inert={Boolean(collapsedSections[sec])}>
            {visibleItems
              .filter((i) => i.section === sec)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl border px-3 py-2 text-[13px] font-medium transition-all duration-200 ${
                      isActive
                        ? "border-rose-200/15 bg-gradient-to-r from-rose-300/15 to-amber-200/5 text-amber-50 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_8px_22px_rgba(0,0,0,.16)]"
                        : "border-transparent text-slate-400 hover:border-white/5 hover:bg-white/[0.045] hover:text-slate-100"
                    }`
                  }
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${location.pathname === item.to ? "bg-rose-200/10 text-rose-200" : "text-slate-500 group-hover:text-amber-100"}`}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="app-shell flex h-dvh min-h-0 overflow-hidden text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-full min-h-0 w-[17rem] shrink-0 flex-col border-r border-white/[0.07] bg-[#151210]/90 lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/[0.07] px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200/20 bg-gradient-to-br from-rose-200/15 to-amber-200/5 text-amber-100 shadow-[0_0_28px_rgba(214,164,130,.12)]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">
              <ShinyText
                text="CampusCore"
                color="#f8eee6"
                shineColor="#e7bda4"
                speed={1.4}
                shineWidth={45}
                softness={0.8}
                trigger="hover"
              />
            </p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-amber-100/45">Academic ERP</p>
          </div>
        </div>
        {renderNavLinks()}
        <div className="border-t border-white/[0.07] p-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.035] px-3 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-rose-200/20 bg-gradient-to-br from-rose-200/20 to-amber-300/10 text-xs font-bold text-amber-100">{initials || "CC"}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-100">{displayName}</p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <StatusBadge label={user.role} />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="app-content-pane flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain">
        {demoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>
                <strong>Demo Mode Active:</strong> Sample SQL records loaded locally in browser storage. Changes are not saved to PostgreSQL.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Demo Data
              </button>
              <button
                type="button"
                onClick={() => toggleDemoMode(false)}
                className="rounded-md bg-amber-900 px-2.5 py-1 font-medium text-white hover:bg-amber-800 dark:bg-amber-700"
              >
                Exit Demo
              </button>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-[60] flex h-[76px] items-center justify-between gap-3 border-b border-white/[0.07] bg-[#171412]/85 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <StaggeredMenu
              className="app-nav-staggered-menu lg:hidden"
              position="right"
              items={staggeredMenuItems}
              displaySocials={false}
              displayItemNumbering
              logoUrl=""
              colors={["#7f1d1d", "#451a03"]}
              menuButtonColor="#f8eee6"
              openMenuButtonColor="#f8eee6"
              accentColor="#e7bda4"
              changeMenuColorOnOpen
              closeOnClickAway
            />
            <div>
              <p className="hidden text-[10px] font-semibold uppercase tracking-[0.19em] text-amber-200/50 sm:block">CAMPUSCORE <span className="mx-1 text-rose-200/40">/</span> {activeItem?.section}</p>
              <h2 className="text-base font-bold tracking-tight text-stone-100 sm:text-lg">{activeItem?.label || "Dashboard"}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
                demoMode
                  ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              }`}
            >
              {demoMode ? <FlaskConical className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />}
              {demoMode ? "Demo Sandbox" : "Live API"}
            </span>

            <button
              type="button"
              onClick={logout}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-100/30 bg-gradient-to-br from-[#f4e5d5] to-[#d9b99f] px-4 py-2.5 text-xs font-bold text-[#251912] shadow-[0_8px_24px_rgba(0,0,0,.22)] transition hover:-translate-y-0.5 hover:from-[#fff3e4] hover:to-[#e8c9ad] hover:shadow-[0_10px_28px_rgba(0,0,0,.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171412]"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 sm:p-6 lg:p-8">
          <AnimatedContent key={location.pathname} trigger="mount" distance={10} duration={0.38} initialOpacity={0.25} scale={0.995}>
            {children}
          </AnimatedContent>
        </main>
      </div>

    </div>
  );
};
