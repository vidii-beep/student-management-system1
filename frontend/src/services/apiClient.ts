import { GRADING_SCALE } from "../data/demoSeed";
import {
  AttendanceReportRow,
  BookIssue,
  GradingTier,
  PaginatedResponse,
  StudentFeeSummary,
  UserAccount,
  UserRole,
} from "../types/models";
import {
  demoAttendanceReport,
  demoBulkAttendance,
  demoComputeFeeSummary,
  demoCreate,
  demoDashboardSummary,
  demoDelete,
  demoList,
  demoReturnBook,
  demoUpdate,
  loadDemoDb,
} from "./demoStore";

const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "http://127.0.0.1:8000/api";
const ENV_DEMO_DEFAULT = String(import.meta.env.VITE_DEMO_MODE || "false").toLowerCase() === "true";

const STORAGE_ACCESS = "campuscore_access_token";
const STORAGE_REFRESH = "campuscore_refresh_token";
const STORAGE_USER = "campuscore_auth_user";
const STORAGE_DEMO_MODE = "campuscore_demo_mode";

export function isDemoModeEnabled(): boolean {
  const override = localStorage.getItem(STORAGE_DEMO_MODE);
  if (override !== null) return override === "true";
  return ENV_DEMO_DEFAULT;
}

export function setDemoModeEnabled(enabled: boolean) {
  localStorage.setItem(STORAGE_DEMO_MODE, enabled ? "true" : "false");
}

export function getApiBaseUrl(): string {
  return ENV_API_BASE.replace(/\/+$/, "");
}

export function getStoredUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_USER);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(STORAGE_ACCESS);
}

export function clearSession() {
  localStorage.removeItem(STORAGE_ACCESS);
  localStorage.removeItem(STORAGE_REFRESH);
  localStorage.removeItem(STORAGE_USER);
}

function storeSession(user: UserAccount, access?: string, refresh?: string) {
  localStorage.setItem(STORAGE_USER, JSON.stringify(user));
  if (access) localStorage.setItem(STORAGE_ACCESS, access);
  if (refresh) localStorage.setItem(STORAGE_REFRESH, refresh);
}

function getDemoUserForRole(role: UserRole): UserAccount {
  const db = loadDemoDb();
  const base = db.users.find((u) => u.role === role) || db.users[0];
  if (role === "Student") {
    const stu = db.students.find((s) => s.student_id === base.student) || db.students[0];
    return { ...base, student_profile: stu };
  }
  if (role === "Faculty") {
    const fac = db.faculty.find((f) => f.faculty_id === base.faculty) || db.faculty[0];
    return { ...base, faculty_profile: fac };
  }
  return base;
}

async function rawFetch(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = getAccessToken();
  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });

  if (res.status === 401 && retry && localStorage.getItem(STORAGE_REFRESH)) {
    const refreshRes = await fetch(`${getApiBaseUrl()}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: localStorage.getItem(STORAGE_REFRESH) }),
    });
    if (refreshRes.ok) {
      const data = await refreshRes.json();
      storeSession(data.user, data.tokens.access, data.tokens.refresh);
      return rawFetch(path, init, false);
    } else {
      clearSession();
      window.dispatchEvent(new Event("campuscore:session-expired"));
    }
  }
  return res;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Unexpected server response (${res.status}).`);
  }
  if (!res.ok) {
    const firstFieldError =
      data.errors && typeof data.errors === "object"
        ? Object.entries(data.errors as Record<string, unknown>)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
            .join(" | ")
        : "";
    throw new Error(String(data.detail || firstFieldError || `Request failed (${res.status})`));
  }
  return data as T;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const apiClient = {
  async login(username: string, password: string): Promise<UserAccount> {
    if (isDemoModeEnabled()) {
      const lower = username.trim().toLowerCase();
      let role: UserRole = "Admin";
      if (lower.includes("faculty") || lower.includes("amit")) role = "Faculty";
      else if (lower.includes("student") || lower.includes("rahul")) role = "Student";
      const demoUser = getDemoUserForRole(role);
      storeSession(demoUser, "demo-local-token", "demo-local-refresh");
      return demoUser;
    }
    const res = await fetch(`${getApiBaseUrl()}/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await parseJsonOrThrow<{
      user: UserAccount;
      tokens: { access: string; refresh: string };
    }>(res);
    storeSession(data.user, data.tokens.access, data.tokens.refresh);
    return data.user;
  },

  demoQuickLogin(role: UserRole): UserAccount {
    setDemoModeEnabled(true);
    const demoUser = getDemoUserForRole(role);
    storeSession(demoUser, "demo-local-token", "demo-local-refresh");
    return demoUser;
  },

  async fetchMe(): Promise<UserAccount> {
    if (isDemoModeEnabled()) {
      const stored = getStoredUser();
      if (!stored) throw new Error("Not signed in.");
      return stored;
    }
    const res = await rawFetch("/auth/me/");
    const data = await parseJsonOrThrow<{ user: UserAccount }>(res);
    storeSession(data.user);
    return data.user;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ detail: string }> {
    if (isDemoModeEnabled()) {
      return { detail: "Password change simulated in Demo Mode (local sandbox)." };
    }
    const res = await rawFetch("/auth/change-password/", {
      method: "POST",
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    return parseJsonOrThrow<{ detail: string }>(res);
  },

  async healthCheck(): Promise<{ status: string; database_connected: boolean; engine: string }> {
    if (isDemoModeEnabled()) {
      return { status: "demo", database_connected: false, engine: "browser-demo-sandbox" };
    }
    const res = await fetch(`${getApiBaseUrl()}/health/`);
    return parseJsonOrThrow(res);
  },

  async getGradingScale(): Promise<GradingTier[]> {
    if (isDemoModeEnabled()) return GRADING_SCALE;
    const res = await rawFetch("/config/grading-scale/");
    const data = await parseJsonOrThrow<{ grading_scale: GradingTier[] }>(res);
    return data.grading_scale;
  },

  async getDashboardSummary(): Promise<Record<string, unknown>> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoDashboardSummary(user);
    }
    const res = await rawFetch("/dashboard/summary/");
    return parseJsonOrThrow(res);
  },

  async list<T>(
    resource: string,
    params: Record<string, string | number | undefined> = {}
  ): Promise<PaginatedResponse<T>> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoList<T>(resource, user, params);
    }
    const res = await rawFetch(`/${resource}/${buildQuery(params)}`);
    return parseJsonOrThrow<PaginatedResponse<T>>(res);
  },

  async create<T>(resource: string, payload: Record<string, unknown>): Promise<T> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoCreate<T>(resource, user, payload);
    }
    const res = await rawFetch(`/${resource}/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow<T>(res);
  },

  async update<T>(resource: string, id: number, payload: Record<string, unknown>): Promise<T> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoUpdate<T>(resource, user, id, payload);
    }
    const res = await rawFetch(`/${resource}/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow<T>(res);
  },

  async remove(resource: string, id: number): Promise<void> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      demoDelete(resource, user, id);
      return;
    }
    const res = await rawFetch(`/${resource}/${id}/`, { method: "DELETE" });
    await parseJsonOrThrow<void>(res);
  },

  async bulkMarkAttendance(
    subjectId: number,
    attendanceDate: string,
    records: { student_id: number; status: "Present" | "Absent" | "Late" }[]
  ): Promise<{ saved_count: number }> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoBulkAttendance(user, subjectId, attendanceDate, records);
    }
    const res = await rawFetch("/attendance/bulk/", {
      method: "POST",
      body: JSON.stringify({ subject_id: subjectId, attendance_date: attendanceDate, records }),
    });
    return parseJsonOrThrow<{ saved_count: number }>(res);
  },

  async getAttendanceReport(): Promise<AttendanceReportRow[]> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoAttendanceReport(user);
    }
    const res = await rawFetch("/attendance/report/");
    const data = await parseJsonOrThrow<{ results: AttendanceReportRow[] }>(res);
    return data.results;
  },

  async getStudentFeeSummary(studentId?: number): Promise<StudentFeeSummary[]> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoComputeFeeSummary(loadDemoDb(), user, studentId);
    }
    const res = await rawFetch(`/fees/student-summary/${buildQuery({ student: studentId })}`);
    const data = await parseJsonOrThrow<{ results: StudentFeeSummary[] }>(res);
    return data.results;
  },

  async returnBook(issueId: number, returnDate?: string): Promise<BookIssue> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      return demoReturnBook(user, issueId, returnDate);
    }
    const res = await rawFetch(`/book-issues/${issueId}/return/`, {
      method: "POST",
      body: JSON.stringify(returnDate ? { return_date: returnDate } : {}),
    });
    return parseJsonOrThrow<BookIssue>(res);
  },

  async exportStudentsCsv(params: Record<string, string | number | undefined> = {}): Promise<void> {
    if (isDemoModeEnabled()) {
      const user = getStoredUser();
      if (!user) throw new Error("Not authenticated.");
      const res = demoList<Record<string, unknown>>("students", user, { ...params, page_size: 1000 });
      const headers = ["Roll Number", "First Name", "Last Name", "Email", "Phone", "Gender", "Department", "Course", "Admission Year"];
      const lines = [
        headers.join(","),
        ...res.results.map((s) =>
          [s.roll_number, s.first_name, s.last_name, s.email, s.phone, s.gender, s.department_name, s.course_name, s.admission_year]
            .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
            .join(",")
        ),
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "students_export_demo.csv";
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const res = await rawFetch(`/students/export-csv/${buildQuery(params)}`);
    if (!res.ok) throw new Error("Failed to export CSV.");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  },
};
