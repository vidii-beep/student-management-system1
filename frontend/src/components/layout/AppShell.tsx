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
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  UserCheck,
  Users,
  WalletCards,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useTheme } from "../../contexts/ThemeContext";
import { apiClient } from "../../services/apiClient";
import { resetDemoDb } from "../../services/demoStore";
import { UserRole } from "../../types/models";
import { Modal } from "../ui/Modal";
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
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const location = useLocation();
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await apiClient.changePassword(currentPwd, newPwd);
      showToast(res.detail, "success");
      setPwdOpen(false);
      setCurrentPwd("");
      setNewPwd("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update password.", "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const renderNavLinks = () => (
    <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
      {sections.map((sec) => (
        <div key={sec}>
          <button type="button" onClick={() => setCollapsedSections((state) => ({ ...state, [sec]: !state[sec] }))}
            className="mb-1.5 flex w-full items-center justify-between px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/55 transition hover:text-amber-100">
            <span>{sec}</span><ChevronDown className={`h-3.5 w-3.5 transition-transform ${collapsedSections[sec] ? "-rotate-90" : ""}`} />
          </button>
          {!collapsedSections[sec] && <div className="space-y-1">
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
          </div>}
        </div>
      ))}
    </div>
  );

  return (
    <div className="app-shell flex min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[17rem] shrink-0 flex-col border-r border-white/[0.07] bg-[#151210]/90 lg:flex">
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
      <div className="flex min-w-0 flex-1 flex-col">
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
              onClick={toggleTheme}
              className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/5"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setPwdOpen(true)}
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-200/20 hover:bg-white/5 sm:inline-flex"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Password
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-200/20 hover:bg-rose-300/10 hover:text-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <Modal open={pwdOpen} onClose={() => setPwdOpen(false)} title="Change Account Password" size="sm">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              New Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwdOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPwd}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingPwd ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
