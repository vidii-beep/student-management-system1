import React, { useEffect, useState } from "react";
import { Check, ClipboardCheck, Pencil, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import {
  AttendanceRecord,
  AttendanceReportRow,
  Course,
  Department,
  Student,
  Subject,
} from "../types/models";

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canMark = user?.role === "Admin" || user?.role === "Faculty";
  const isAdmin = user?.role === "Admin";

  const [tab, setTab] = useState<"history" | "mark" | "report">(canMark ? "mark" : "history");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [report, setReport] = useState<AttendanceReportRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Bulk marking state
  const [markDept, setMarkDept] = useState("");
  const [markCourse, setMarkCourse] = useState("");
  const [markSubject, setMarkSubject] = useState("");
  const [markDate, setMarkDate] = useState(new Date().toISOString().slice(0, 10));
  const [statusMap, setStatusMap] = useState<Record<number, "Present" | "Absent" | "Late">>({});
  const [savingBulk, setSavingBulk] = useState(false);

  // Edit single attendance
  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<"Present" | "Absent" | "Late">("Present");
  const [deleting, setDeleting] = useState<AttendanceRecord | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [attRes, repRes, dRes, cRes, subRes] = await Promise.all([
        apiClient.list<AttendanceRecord>("attendance", {
          search,
          subject: subjectFilter,
          attendance_date: dateFilter,
          page_size: 200,
        }),
        apiClient.getAttendanceReport(),
        apiClient.list<Department>("departments", { page_size: 100 }),
        apiClient.list<Course>("courses", { page_size: 100 }),
        apiClient.list<Subject>("subjects", { page_size: 100 }),
      ]);
      setRecords(attRes.results);
      setReport(repRes);
      setDepartments(dRes.results);
      setCourses(cRes.results);
      setSubjects(subRes.results);

      if (canMark) {
        const stuRes = await apiClient.list<Student>("students", { page_size: 200 });
        setStudents(stuRes.results);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load attendance.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, subjectFilter, dateFilter]);

  const filteredCourses = markDept
    ? courses.filter((c) => String(c.department) === markDept)
    : courses;
  const filteredSubjects = markCourse
    ? subjects.filter((s) => String(s.course) === markCourse)
    : subjects;

  const selectedSubjectObj = subjects.find((s) => String(s.subject_id) === markSubject);
  const rosterStudents = students.filter((s) => {
    if (markDept && String(s.department) !== markDept) return false;
    if (markCourse && String(s.course) !== markCourse) return false;
    if (selectedSubjectObj?.course && s.course !== selectedSubjectObj.course) return false;
    return true;
  });

  useEffect(() => {
    if (!markSubject) return;
    const next: Record<number, "Present" | "Absent" | "Late"> = {};
    for (const s of rosterStudents) {
      const existing = records.find(
        (r) => r.student === s.student_id && String(r.subject) === markSubject && r.attendance_date === markDate
      );
      next[s.student_id] = existing ? existing.status : "Present";
    }
    setStatusMap(next);
  }, [markSubject, markDate, students.length]);

  const handleBulkSave = async () => {
    if (!markSubject || !markDate || rosterStudents.length === 0) {
      showToast("Select a subject with enrolled students first.", "error");
      return;
    }
    setSavingBulk(true);
    try {
      const payload = rosterStudents.map((s) => ({
        student_id: s.student_id,
        status: statusMap[s.student_id] || "Present",
      }));
      const res = await apiClient.bulkMarkAttendance(Number(markSubject), markDate, payload);
      showToast(`Saved attendance for ${res.saved_count} students.`, "success");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save attendance.", "error");
    } finally {
      setSavingBulk(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiClient.update("attendance", editing.attendance_id, { status: editStatus });
      showToast("Attendance updated.", "success");
      setEditing(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update attendance.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("attendance", deleting.attendance_id);
      showToast("Attendance record deleted.", "success");
      setDeleting(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete attendance.", "error");
    }
  };

  const historyCols: ColumnDef<AttendanceRecord>[] = [
    { key: "attendance_date", header: "Date", render: (r) => <span className="tabular-nums text-xs font-medium">{r.attendance_date}</span> },
    { key: "roll_number", header: "Roll No.", render: (r) => <span className="font-mono text-xs font-semibold text-indigo-600">{r.roll_number}</span> },
    { key: "student_name", header: "Student", render: (r) => <span className="font-medium">{r.student_name}</span> },
    { key: "subject_name", header: "Subject", render: (r) => <span className="text-xs">{r.subject_name} ({r.subject_code})</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge label={r.status} /> },
    { key: "faculty_name", header: "Marked By", render: (r) => <span className="text-xs text-slate-500">{r.faculty_name || "Admin"}</span> },
    ...(canMark
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (r: AttendanceRecord) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(r);
                    setEditStatus(r.status);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const reportCols: ColumnDef<AttendanceReportRow>[] = [
    { key: "roll_number", header: "Roll No.", render: (r) => <span className="font-mono text-xs font-semibold text-indigo-600">{r.roll_number}</span> },
    { key: "student_name", header: "Student", render: (r) => <span className="font-medium">{r.student_name}</span> },
    { key: "subject_name", header: "Subject", render: (r) => <span className="text-xs">{r.subject_name} ({r.subject_code})</span> },
    { key: "present", header: "Present", render: (r) => <span className="tabular-nums text-xs text-emerald-600 font-semibold">{r.present}</span> },
    { key: "late", header: "Late", render: (r) => <span className="tabular-nums text-xs text-amber-600 font-semibold">{r.late}</span> },
    { key: "absent", header: "Absent", render: (r) => <span className="tabular-nums text-xs text-rose-600 font-semibold">{r.absent}</span> },
    {
      key: "percentage",
      header: "Attendance %",
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className={`h-full ${r.percentage >= 75 ? "bg-emerald-500" : r.percentage >= 50 ? "bg-amber-500" : "bg-rose-500"}`}
              style={{ width: `${Math.min(100, r.percentage)}%` }}
            />
          </div>
          <span className="tabular-nums text-xs font-bold">{r.percentage}%</span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Attendance Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Daily class attendance tracking and percentage analytics</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {canMark && (
            <button type="button" onClick={() => setTab("mark")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "mark" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Mark Attendance
            </button>
          )}
          <button type="button" onClick={() => setTab("history")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "history" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            History ({records.length})
          </button>
          <button type="button" onClick={() => setTab("report")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "report" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            Reports &amp; Charts
          </button>
        </div>
      </div>

      {tab === "mark" && canMark && (
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Department</label>
              <select value={markDept} onChange={(e) => { setMarkDept(e.target.value); setMarkCourse(""); setMarkSubject(""); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">All Departments</option>
                {departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Course</label>
              <select value={markCourse} onChange={(e) => { setMarkCourse(e.target.value); setMarkSubject(""); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">All Courses</option>
                {filteredCourses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Subject *</label>
              <select value={markSubject} onChange={(e) => setMarkSubject(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Subject</option>
                {filteredSubjects.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} — {s.subject_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Date *</label>
              <input type="date" value={markDate} onChange={(e) => setMarkDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>

          {!markSubject ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-700">
              Select a subject above to display enrolled students and mark attendance.
            </div>
          ) : rosterStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-700">
              No students matched for this subject/course.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/60">
                    <tr>
                      <th className="px-4 py-3">Roll No.</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rosterStudents.map((stu) => {
                      const current = statusMap[stu.student_id] || "Present";
                      return (
                        <tr key={stu.student_id}>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">{stu.roll_number}</td>
                          <td className="px-4 py-3 font-medium">{stu.first_name} {stu.last_name}</td>
                          <td className="px-4 py-3">
                            <div className="inline-flex gap-1.5">
                              {(["Present", "Absent", "Late"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setStatusMap({ ...statusMap, [stu.student_id]: st })}
                                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    current === st
                                      ? st === "Present"
                                        ? "bg-emerald-600 text-white"
                                        : st === "Absent"
                                        ? "bg-rose-600 text-white"
                                        : "bg-amber-500 text-white"
                                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleBulkSave}
                  disabled={savingBulk}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  {savingBulk ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "history" && (
        <DataTable
          columns={historyCols}
          data={records}
          loading={loading}
          getRowKey={(r) => r.attendance_id}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search student name or roll no..."
          filters={
            <>
              <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                <option value="">All Subjects</option>
                {subjects.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} — {s.subject_name}</option>)}
              </select>
              <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </>
          }
        />
      )}

      {tab === "report" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Attendance Percentage Overview</h3>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.slice(0, 12)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="roll_number" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" name="Attendance %" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DataTable
            columns={reportCols}
            data={report}
            loading={loading}
            getRowKey={(r) => `${r.student_id}-${r.subject_id}`}
          />
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Attendance Record" size="sm">
        <form onSubmit={handleEditSave} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {editing?.student_name} ({editing?.roll_number}) — {editing?.subject_name} on {editing?.attendance_date}
          </p>
          <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as "Present" | "Absent" | "Late")} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Update</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} message="Delete this attendance record?" />
    </div>
  );
};
