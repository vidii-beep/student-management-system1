import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { AppShell } from "./components/layout/AppShell";
import ClickSpark from "./components/ui/ClickSpark";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import { AcademicCalendarPage } from "./pages/AcademicCalendarPage";
import { AnnouncementsPage } from "./pages/AnnouncementsPage";
import { AttendancePage } from "./pages/AttendancePage";
import { CoursesSubjectsPage } from "./pages/CoursesSubjectsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import { EnrollmentsAssignmentsPage } from "./pages/EnrollmentsAssignmentsPage";
import { EventsPage } from "./pages/EventsPage";
import { ExaminationsPage } from "./pages/ExaminationsPage";
import { FacultyPage } from "./pages/FacultyPage";
import { FeesPaymentsPage } from "./pages/FeesPaymentsPage";
import { LibraryPage } from "./pages/LibraryPage";
import { LoginPage } from "./pages/LoginPage";
import { StudentsPage } from "./pages/StudentsPage";
import { TimetablePage } from "./pages/TimetablePage";
import { UsersPage } from "./pages/UsersPage";
import { UserRole } from "./types/models";

const RoleGuard: React.FC<{ roles: UserRole[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-900 dark:bg-slate-900">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Access Restricted</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Your current role (<strong>{user.role}</strong>) does not have permission to view this module.
        </p>
      </div>
    );
  }
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-200 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/students" element={<RoleGuard roles={["Admin", "Faculty"]}><StudentsPage /></RoleGuard>} />
        <Route path="/faculty" element={<FacultyPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/courses" element={<CoursesSubjectsPage />} />
        <Route path="/academic-calendar" element={<AcademicCalendarPage />} />
        <Route path="/enrollments" element={<EnrollmentsAssignmentsPage />} />
        <Route path="/timetable" element={<TimetablePage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/examinations" element={<ExaminationsPage />} />
        <Route path="/fees" element={<RoleGuard roles={["Admin", "Student"]}><FeesPaymentsPage /></RoleGuard>} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/users" element={<RoleGuard roles={["Admin"]}><UsersPage /></RoleGuard>} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
};

const SparkShell: React.FC = () => {
  const { theme } = useTheme();
  return (
    <ClickSpark
      sparkColor={theme === "dark" ? ["#fff7ed", "#f5d6a9", "#d6b68a"] : ["#f5d6a9", "#d6b68a", "#fff7ed"]}
      shape="line"
      sparkCount={8}
      sparkSize={14}
      sparkRadius={30}
      duration={500}
      className="min-h-screen"
    >
      <AppRoutes />
    </ClickSpark>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <SparkShell />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
