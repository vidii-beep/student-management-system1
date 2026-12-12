import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  Layers,
  Megaphone,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatCard } from "../components/ui/StatCard";
import AnimatedContent from "../components/ui/AnimatedContent";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { apiClient } from "../services/apiClient";
import campusHeroImg from "../assets/images/campus-hero.jpg";
import eventsBannerImg from "../assets/images/events-banner.jpg";

const CHART_COLORS = ["#c58e75", "#a97b68", "#cfac7c", "#8d9d91", "#bd7771", "#b29aaf"];

function formatCurrency(val: number | string | undefined) {
  const num = Number(val || 0);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num);
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getDashboardSummary();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.role]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error || "Dashboard data unavailable."}</span>
          </div>
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const role = String(data.role || user?.role || "Student");
  const stats = (data.stats || {}) as Record<string, number>;
  const announcements = (data.latest_announcements || []) as Array<Record<string, unknown>>;
  const events = (data.upcoming_events || []) as Array<Record<string, unknown>>;

  if (role === "Admin") {
    const charts = (data.charts || {}) as Record<string, unknown>;
    const deptDist = (charts.department_distribution || []) as Array<Record<string, unknown>>;
    const enrollmentStats = (charts.enrollment_statistics || []) as Array<Record<string, unknown>>;
    const attRaw = (charts.attendance_statistics || {}) as Record<string, number>;
    const attPie = [
      { name: "Present", value: attRaw.Present || 0, color: "#10b981" },
      { name: "Absent", value: attRaw.Absent || 0, color: "#ef4444" },
      { name: "Late", value: attRaw.Late || 0, color: "#f59e0b" },
    ];
    const examPerf = (charts.examination_performance || []) as Array<Record<string, unknown>>;
    const feeOverview = (charts.fee_collection_overview || []) as Array<Record<string, unknown>>;
    const recentStudents = (data.recent_students || []) as Array<Record<string, unknown>>;
    const upcomingExams = (data.upcoming_examinations || []) as Array<Record<string, unknown>>;
    const recentPayments = (data.recent_payments || []) as Array<Record<string, unknown>>;
    const attendanceTotal = Object.values(attRaw).reduce((sum, value) => sum + Number(value || 0), 0);
    const attendanceRate = attendanceTotal ? Math.round((Number(attRaw.Present || 0) / attendanceTotal) * 100) : 0;
    const examAverage = examPerf.length ? Math.round(examPerf.reduce((sum, row) => sum + Number(row.average_percentage || 0), 0) / examPerf.length) : 0;

    return (
      <div className="space-y-6">
        {/* Header Banner + Quick Actions */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-xs dark:border-slate-800">
          <img
            src={campusHeroImg}
            alt="CampusCore institutional campus"
            className="h-44 w-full object-cover opacity-55 sm:h-48"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/35" />
          <div className="absolute inset-0 flex flex-col justify-between p-5 sm:flex-row sm:items-end sm:p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-200">CampusCore Executive Console</p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Welcome back, {user?.username}</h1>
              <p className="mt-1 text-sm text-slate-200/90">
                Your institutional overview <span className="mx-1 text-rose-200/60">·</span> Administrator
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 sm:mt-0">
              <Link
                to="/students"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Manage Students <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/attendance"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20"
              >
                Mark Attendance
              </Link>
              <Link
                to="/fees"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20"
              >
                Record Payment
              </Link>
            </div>
          </div>
        </div>

        {/* 8 KPI Stat Cards */}
        <AnimatedContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" trigger="mount" distance={12} duration={0.5} initialOpacity={0.2} stagger={0.07} scale={0.98}>
          <StatCard title="Total Students" value={stats.total_students ?? 0} subtitle="Enrolled student profiles" icon={<GraduationCap className="h-5 w-5" />} accent="indigo" />
          <StatCard title="Total Faculty" value={stats.total_faculty ?? 0} subtitle="Academic staff" icon={<UserCheck className="h-5 w-5" />} accent="sky" />
          <StatCard title="Departments" value={stats.total_departments ?? 0} subtitle="Academic units" icon={<Building2 className="h-5 w-5" />} accent="indigo" />
          <StatCard title="Courses" value={stats.total_courses ?? 0} subtitle="Degree programs" icon={<BookOpen className="h-5 w-5" />} accent="sky" />
          <StatCard title="Subjects" value={stats.total_subjects ?? 0} subtitle="Curriculum courses" icon={<Layers className="h-5 w-5" />} accent="amber" />
          <StatCard title="Enrollments" value={stats.total_enrollments ?? 0} subtitle="Semester registrations" icon={<Users className="h-5 w-5" />} accent="emerald" />
          <StatCard title="Fee Collected" value={formatCurrency(stats.total_fee_collection)} subtitle="Verified payments" icon={<CreditCard className="h-5 w-5" />} accent="emerald" />
          <StatCard title="Pending Fees" value={formatCurrency(stats.pending_fee_amount)} subtitle="Outstanding balance" icon={<CreditCard className="h-5 w-5" />} accent="rose" />
          <StatCard title="Attendance" value={attendanceRate} suffix="%" subtitle={`${attendanceTotal} recorded sessions`} icon={<ClipboardCheck className="h-5 w-5" />} accent="emerald" />
          <StatCard title="Avg Exam Score" value={examAverage} suffix="%" subtitle="Across recorded examinations" icon={<Award className="h-5 w-5" />} accent="amber" />
        </AnimatedContent>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Department-wise Student Distribution</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Active student counts by department</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="department_code" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students_count" name="Students" radius={[6, 6, 0, 0]}>
                    {deptDist.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Enrollment by Course</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Course enrollment counts</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={enrollmentStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="course__course_code" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Enrollments" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Attendance Breakdown</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Across recorded sessions</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={attPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                    {attPie.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Fee Collection Overview</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Collected vs pending amounts per course</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feeOverview}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="course_code" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Examination Performance</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Average percentage scored per assessment</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={examPerf}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="examination_name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="average_percentage" name="Avg %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Activity Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Student Registrations</h3>
              <Link to="/students" className="text-xs font-medium text-indigo-600 hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {recentStudents.length === 0 && <p className="text-xs text-slate-500">No students recorded yet.</p>}
              {recentStudents.map((s) => (
                <div key={String(s.student_id)} className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {String(s.first_name)} {String(s.last_name)}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {String(s.roll_number)} · {String(s.course_code || s.department_code || "")}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400">{String(s.admission_year || "")}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Payments</h3>
              <Link to="/fees" className="text-xs font-medium text-indigo-600 hover:underline">Ledger</Link>
            </div>
            <div className="space-y-3">
              {recentPayments.length === 0 && <p className="text-xs text-slate-500">No payments recorded.</p>}
              {recentPayments.map((p) => (
                <div key={String(p.payment_id)} className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{String(p.student_name)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {String(p.payment_method || "Direct")} · {String(p.payment_date)}
                    </p>
                  </div>
                  <span className="tabular-nums text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(Number(p.amount_paid))}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Upcoming Examinations</h3>
              <Link to="/examinations" className="text-xs font-medium text-indigo-600 hover:underline">Manage</Link>
            </div>
            <div className="space-y-3">
              {upcomingExams.length === 0 && <p className="text-xs text-slate-500">No upcoming exams scheduled.</p>}
              {upcomingExams.map((ex) => (
                <div key={String(ex.examination_id)} className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{String(ex.examination_name)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {String(ex.subject_code || ex.subject_name || "")} · Max {String(ex.total_marks)}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500">{String(ex.examination_date || "TBD")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <CampusFeedRow announcements={announcements} events={events} />
      </div>
    );
  }

  if (role === "Faculty") {
    const profile = (data.faculty_profile || {}) as Record<string, unknown>;
    const assignedSubjects = (data.assigned_subjects || []) as Array<Record<string, unknown>>;
    const timetable = (data.timetable || []) as Array<Record<string, unknown>>;
    const upcomingExams = (data.upcoming_examinations || []) as Array<Record<string, unknown>>;
    const facultyMetric = (key: string, fallback: number) => {
      const value = Number(stats[key]);
      return Number.isFinite(value) && value >= 0 ? value : fallback;
    };
    const assignedStudents = Number(stats.assigned_students ?? data.assigned_student_count);

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-rose-200/20 bg-gradient-to-br from-rose-200/20 to-amber-200/10 text-lg font-bold text-amber-100">{String(profile.faculty_name || user?.username || "F").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-200/80">Welcome back · Faculty Workspace</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {String(profile.faculty_name || user?.username)}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {String(profile.designation || "Faculty")} · {String(profile.department_name || "")} · Joined {String(profile.joining_date || "—")}
              </p></div>
            </div>
            <div className="flex gap-2">
              <Link to="/attendance" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                Mark Attendance
              </Link>
              <Link to="/examinations" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
                Enter Marks
              </Link>
            </div>
          </div>
        </div>

        <AnimatedContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" trigger="mount" distance={12} duration={0.5} initialOpacity={0.2} stagger={0.07} scale={0.98}>
          <StatCard title="Assigned Subjects" value={facultyMetric("assigned_subjects", assignedSubjects.length)} icon={<BookOpen className="h-5 w-5" />} accent="indigo" valueSize="large" />
          <StatCard title="Assigned Students" value={Number.isFinite(assignedStudents) && assignedStudents >= 0 ? assignedStudents : 0} icon={<GraduationCap className="h-5 w-5" />} accent="sky" valueSize="large" />
          <StatCard title="Timetable Slots" value={facultyMetric("timetable_classes", timetable.length)} icon={<CalendarClock className="h-5 w-5" />} accent="emerald" valueSize="large" />
          <StatCard title="Subject Exams" value={facultyMetric("upcoming_exams", upcomingExams.length)} icon={<Award className="h-5 w-5" />} accent="amber" valueSize="large" />
        </AnimatedContent>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Assigned Subjects</h3>
            <div className="space-y-2.5">
              {assignedSubjects.length === 0 && <p className="text-xs text-slate-500">No subjects assigned yet.</p>}
              {assignedSubjects.map((a) => (
                <div key={String(a.faculty_subject_id)} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{String(a.subject_name)}</p>
                    <p className="text-xs text-slate-500">{String(a.subject_code)} · Sem {String(a.semester_number)} ({String(a.year_name)})</p>
                  </div>
                  <StatusBadge label="Assigned" variant="indigo" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Weekly Teaching Schedule</h3>
            <div className="space-y-2.5">
              {timetable.length === 0 && <p className="text-xs text-slate-500">No timetable slots assigned.</p>}
              {timetable.map((slot) => (
                <div key={String(slot.timetable_id)} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{String(slot.subject_name)}</p>
                    <p className="text-xs text-slate-500">{String(slot.day_of_week)} · {String(slot.start_time).slice(0, 5)}–{String(slot.end_time).slice(0, 5)}</p>
                  </div>
                  <StatusBadge label={String(slot.classroom || "Room TBD")} variant="sky" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Examinations for Your Subjects</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingExams.map((ex) => (
              <div key={String(ex.examination_id)} className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{String(ex.examination_name)}</p>
                <p className="mt-1 text-xs text-slate-500">{String(ex.subject_name)} · {String(ex.examination_date || "TBD")}</p>
                <p className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">Max Marks: {String(ex.total_marks)}</p>
              </div>
            ))}
          </div>
        </div>

        <CampusFeedRow announcements={announcements} events={events} />
      </div>
    );
  }

  // Student Role Dashboard
  const profile = (data.student_profile || {}) as Record<string, unknown>;
  const feeSummary = (data.fee_summary || {}) as Record<string, number>;
  const recentMarks = (data.recent_marks || []) as Array<Record<string, unknown>>;
  const issuedBooks = (data.issued_books || []) as Array<Record<string, unknown>>;
  const timetable = (data.timetable || []) as Array<Record<string, unknown>>;

  return (
    <div className="space-y-6">
      {/* Student Personal Profile Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="relative min-h-16 pl-20">
            <span className="absolute left-0 top-1 grid h-16 w-16 place-items-center rounded-full border border-rose-200/20 bg-gradient-to-br from-rose-200/20 to-amber-200/10 text-xl font-bold text-amber-100">{`${String(profile.first_name || user?.username || "S")[0]}${String(profile.last_name || "")[0]}`.toUpperCase()}</span>
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {String(profile.roll_number || "STUDENT")}
              </span>
              <span className="text-xs text-slate-500">Admission {String(profile.admission_year || "—")}</span>
            </div>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-200/80">Welcome back</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {String(profile.first_name || "")} {String(profile.last_name || user?.username)}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {String(profile.course_name || "Unassigned Course")} · {String(profile.department_name || "")}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            <span><strong>Email:</strong> {String(profile.email || "—")}</span>
            <span><strong>Phone:</strong> {String(profile.phone || "—")}</span>
            <span><strong>DOB:</strong> {String(profile.date_of_birth || "—")}</span>
            <span><strong>Gender:</strong> {String(profile.gender || "—")}</span>
            <span className="col-span-2"><strong>Address:</strong> {String(profile.address || "—")}</span>
          </div>
        </div>
      </div>

      <AnimatedContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" trigger="mount" distance={12} duration={0.5} initialOpacity={0.2} stagger={0.07} scale={0.98}>
        <StatCard title="Attendance" value={Number(stats.attendance_percentage ?? 0)} suffix="%" subtitle={`${stats.attendance_total ?? 0} total sessions`} icon={<ClipboardCheck className="h-5 w-5" />} accent="emerald" />
        <StatCard title="Assessments" value={stats.exams_taken ?? 0} subtitle="Graded exams" icon={<Award className="h-5 w-5" />} accent="indigo" />
        <StatCard title="Pending Fee" value={formatCurrency(feeSummary.pending_balance)} subtitle={`Paid ${formatCurrency(feeSummary.total_paid)}`} icon={<CreditCard className="h-5 w-5" />} accent={feeSummary.pending_balance > 0 ? "amber" : "emerald"} />
        <StatCard title="Issued Books" value={stats.issued_books ?? 0} subtitle="Currently borrowed" icon={<BookMarked className="h-5 w-5" />} accent="sky" />
      </AnimatedContent>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Marks &amp; Grades</h3>
            <Link to="/examinations" className="text-xs font-medium text-indigo-600 hover:underline">All results</Link>
          </div>
          <div className="space-y-2.5">
            {recentMarks.length === 0 && <p className="text-xs text-slate-500">No marks published yet.</p>}
            {recentMarks.map((m) => (
              <div key={String(m.marks_id)} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{String(m.examination_name)}</p>
                  <p className="text-xs text-slate-500">{String(m.marks_obtained)} / {String(m.total_marks)} ({String(m.percentage ?? 0)}%)</p>
                </div>
                <StatusBadge label={String(m.grade || "-")} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Weekly Timetable</h3>
            <Link to="/timetable" className="text-xs font-medium text-indigo-600 hover:underline">Full schedule</Link>
          </div>
          <div className="space-y-2.5">
            {timetable.length === 0 && <p className="text-xs text-slate-500">No classes scheduled.</p>}
            {timetable.map((t) => (
              <div key={String(t.timetable_id)} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{String(t.subject_name)}</p>
                  <p className="text-xs text-slate-500">{String(t.day_of_week)} · {String(t.start_time).slice(0, 5)}–{String(t.end_time).slice(0, 5)}</p>
                </div>
                <span className="text-xs font-medium text-slate-500">{String(t.classroom || "")}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Library Books</h3>
            <Link to="/library" className="text-xs font-medium text-indigo-600 hover:underline">Library</Link>
          </div>
          <div className="space-y-2.5">
            {issuedBooks.length === 0 && <p className="text-xs text-slate-500">No issued books.</p>}
            {issuedBooks.map((b) => (
              <div key={String(b.issue_id)} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{String(b.book_title)}</p>
                  <p className="text-xs text-slate-500">Due: {String(b.due_date)}</p>
                </div>
                <StatusBadge label={b.return_date ? "Returned" : "Issued"} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <CampusFeedRow announcements={announcements} events={events} />
    </div>
  );
};

const CampusFeedRow: React.FC<{
  announcements: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
}> = ({ announcements, events }) => (
  <div className="grid gap-6 lg:grid-cols-2">
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Latest Announcements</h3>
        </div>
        <Link to="/announcements" className="text-xs font-medium text-indigo-600 hover:underline">View all</Link>
      </div>
      <div className="space-y-3">
        {announcements.length === 0 && <p className="text-xs text-slate-500">No active announcements.</p>}
        {announcements.map((a) => (
          <div key={String(a.announcement_id)} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{String(a.title)}</p>
              <span className="text-[11px] text-slate-400">{String(a.published_date)}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{String(a.description || "")}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-sky-600" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Upcoming College Events</h3>
        </div>
        <Link to="/events" className="text-xs font-medium text-indigo-600 hover:underline">Calendar</Link>
      </div>
      <div className="relative mb-3 overflow-hidden rounded-xl">
        <img
          src={eventsBannerImg}
          alt="Campus auditorium symposium"
          className="h-28 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
        <span className="absolute bottom-2 left-3 text-[11px] font-semibold tracking-wide text-white/95">
          Featured Campus Gatherings &amp; Symposiums
        </span>
      </div>
      <div className="space-y-3">
        {events.length === 0 && <p className="text-xs text-slate-500">No upcoming events.</p>}
        {events.map((ev) => (
          <div key={String(ev.event_id)} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{String(ev.event_name)}</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{String(ev.description || "")}</p>
              <p className="mt-1 text-[11px] font-medium text-sky-600 dark:text-sky-400">{String(ev.venue || "Campus")}</p>
            </div>
            <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-200">
              {String(ev.event_date)}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
