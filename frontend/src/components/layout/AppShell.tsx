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
  CreditCard,
  Database,
  FlaskConical,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useTheme } from "../../contexts/ThemeContext";
import { apiClient } from "../../services/apiClient";
import { resetDemoDb } from "../../services/demoStore";
import { UserRole } from "../../types/models";
import { Modal } from "../ui/Modal";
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
  { to: "/fees", label: "Fees & Payments", icon: <CreditCard className="h-4 w-4" />, roles: ["Admin", "Student"], section: "Finance" },
  { to: "/library", label: "Library", icon: <BookMarked className="h-4 w-4" />, roles: ["Admin", "Student", "Faculty"], section: "Campus" },
  { to: "/announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Campus" },
  { to: "/events", label: "Events", icon: <Calendar className="h-4 w-4" />, roles: ["Admin", "Faculty", "Student"], section: "Campus" },
  { to: "/users", label: "Users & Roles", icon: <Shield className="h-4 w-4" />, roles: ["Admin"], section: "Administration" },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, demoMode, toggleDemoMode, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const sections = Array.from(new Set(visibleItems.map((i) => i.section)));
  const activeItem = visibleItems.find((i) => i.to === location.pathname) || visibleItems[0];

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
    <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {sections.map((sec) => (
        <div key={sec}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {sec}
          </p>
          <div className="space-y-0.5">
            {visibleItems
              .filter((i) => i.section === sec)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                    }`
                  }
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">CampusCore</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Academic ERP</p>
          </div>
        </div>
        {renderNavLinks()}
        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{user.username}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>
            <StatusBadge label={user.role} />
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold">CampusCore</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks()}
          </aside>
        </div>
      )}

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

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                {activeItem?.label || "Dashboard"}
              </h2>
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
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setPwdOpen(true)}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:inline-flex dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Password
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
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
