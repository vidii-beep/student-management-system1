import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import {
  AcademicYear,
  Course,
  Enrollment,
  Faculty,
  FacultySubject,
  Semester,
  Student,
  Subject,
} from "../types/models";

export const EnrollmentsAssignmentsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [tab, setTab] = useState<"enrollments" | "faculty-subjects">("enrollments");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [assignments, setAssignments] = useState<FacultySubject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const [enrModal, setEnrModal] = useState(false);
  const [editingEnr, setEditingEnr] = useState<Enrollment | null>(null);
  const [enrForm, setEnrForm] = useState({ student: "", course: "", academic_year: "", semester: "", status: "Active" });

  const [fsModal, setFsModal] = useState(false);
  const [fsForm, setFsForm] = useState({ faculty: "", subject: "", academic_year: "", semester: "" });

  const [deleting, setDeleting] = useState<{ type: "enrollments" | "faculty-subjects"; id: number } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [eRes, fsRes, cRes, yRes, semRes, fRes, subRes] = await Promise.all([
        apiClient.list<Enrollment>("enrollments", { page_size: 100 }),
        apiClient.list<FacultySubject>("faculty-subjects", { page_size: 100 }),
        apiClient.list<Course>("courses", { page_size: 100 }),
        apiClient.list<AcademicYear>("academic-years", { page_size: 100 }),
        apiClient.list<Semester>("semesters", { page_size: 100 }),
        apiClient.list<Faculty>("faculty", { page_size: 100 }),
        apiClient.list<Subject>("subjects", { page_size: 100 }),
      ]);
      setEnrollments(eRes.results);
      setAssignments(fsRes.results);
      setCourses(cRes.results);
      setYears(yRes.results);
      setSemesters(semRes.results);
      setFacultyList(fRes.results);
      setSubjects(subRes.results);
      if (user?.role !== "Student") {
        const sRes = await apiClient.list<Student>("students", { page_size: 200 });
        setStudents(sRes.results);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load records.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        student: Number(enrForm.student),
        course: Number(enrForm.course),
        academic_year: Number(enrForm.academic_year),
        semester: Number(enrForm.semester),
        status: enrForm.status,
      };
      if (editingEnr) {
        await apiClient.update("enrollments", editingEnr.enrollment_id, payload);
        showToast("Enrollment updated.", "success");
      } else {
        await apiClient.create("enrollments", payload);
        showToast("Student enrolled.", "success");
      }
      setEnrModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save enrollment.", "error");
    }
  };

  const saveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.create("faculty-subjects", {
        faculty: Number(fsForm.faculty),
        subject: Number(fsForm.subject),
        academic_year: Number(fsForm.academic_year),
        semester: Number(fsForm.semester),
      });
      showToast("Subject assigned to faculty.", "success");
      setFsModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to assign subject.", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove(deleting.type, deleting.id);
      showToast("Record deleted.", "success");
      setDeleting(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete record.", "error");
    }
  };

  const enrCols: ColumnDef<Enrollment>[] = [
    { key: "roll_number", header: "Roll No.", render: (e) => <span className="font-mono text-xs font-semibold text-indigo-600">{e.roll_number}</span> },
    { key: "student_name", header: "Student", render: (e) => <span className="font-medium">{e.student_name}</span> },
    { key: "course_name", header: "Course", render: (e) => <span className="text-xs">{e.course_name}</span> },
    { key: "year_name", header: "Year / Sem", render: (e) => <span className="text-xs">{e.year_name} · Sem {e.semester_number}</span> },
    { key: "enrollment_date", header: "Date", render: (e) => <span className="text-xs">{e.enrollment_date}</span> },
    { key: "status", header: "Status", render: (e) => <StatusBadge label={e.status} /> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (e: Enrollment) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEnr(e);
                    setEnrForm({
                      student: String(e.student || ""),
                      course: String(e.course || ""),
                      academic_year: String(e.academic_year || ""),
                      semester: String(e.semester || ""),
                      status: e.status,
                    });
                    setEnrModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "enrollments", id: e.enrollment_id })}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const fsCols: ColumnDef<FacultySubject>[] = [
    { key: "faculty_name", header: "Faculty", render: (fs) => <span className="font-semibold">{fs.faculty_name}</span> },
    { key: "subject_name", header: "Subject", render: (fs) => <span className="text-sm">{fs.subject_name} <span className="text-xs text-slate-400">({fs.subject_code})</span></span> },
    { key: "year_name", header: "Academic Year", render: (fs) => <span className="text-xs">{fs.year_name}</span> },
    { key: "semester_number", header: "Semester", render: (fs) => <span className="text-xs">Sem {fs.semester_number}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (fs: FacultySubject) => (
              <button
                type="button"
                onClick={() => setDeleting({ type: "faculty-subjects", id: fs.faculty_subject_id })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Enrollments &amp; Faculty Allocations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Student semester registrations and faculty-subject pairings</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => setTab("enrollments")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "enrollments" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Enrollments ({enrollments.length})
            </button>
            <button type="button" onClick={() => setTab("faculty-subjects")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "faculty-subjects" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Faculty Subjects ({assignments.length})
            </button>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (tab === "enrollments") {
                  setEditingEnr(null);
                  setEnrForm({ student: "", course: "", academic_year: "", semester: "", status: "Active" });
                  setEnrModal(true);
                } else {
                  setFsForm({ faculty: "", subject: "", academic_year: "", semester: "" });
                  setFsModal(true);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {tab === "enrollments" ? "Enroll Student" : "Assign Subject"}
            </button>
          )}
        </div>
      </div>

      {tab === "enrollments" ? (
        <DataTable columns={enrCols} data={enrollments} loading={loading} getRowKey={(e) => e.enrollment_id} />
      ) : (
        <DataTable columns={fsCols} data={assignments} loading={loading} getRowKey={(fs) => fs.faculty_subject_id} />
      )}

      <Modal open={enrModal} onClose={() => setEnrModal(false)} title={editingEnr ? "Edit Enrollment" : "Enroll Student"}>
        <form onSubmit={saveEnrollment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Student *</label>
            <select required value={enrForm.student} onChange={(e) => setEnrForm({ ...enrForm, student: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.student_id} value={s.student_id}>{s.roll_number} — {s.first_name} {s.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course *</label>
            <select required value={enrForm.course} onChange={(e) => setEnrForm({ ...enrForm, course: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Course</option>
              {courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Academic Year *</label>
              <select required value={enrForm.academic_year} onChange={(e) => setEnrForm({ ...enrForm, academic_year: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Year</option>
                {years.map((y) => <option key={y.academic_year_id} value={y.academic_year_id}>{y.year_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester *</label>
              <select required value={enrForm.semester} onChange={(e) => setEnrForm({ ...enrForm, semester: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Semester</option>
                {semesters.map((s) => <option key={s.semester_id} value={s.semester_id}>Sem {s.semester_number} ({s.year_name})</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Status</label>
            <select value={enrForm.status} onChange={(e) => setEnrForm({ ...enrForm, status: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Dropped">Dropped</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEnrModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={fsModal} onClose={() => setFsModal(false)} title="Assign Subject to Faculty">
        <form onSubmit={saveAssignment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Faculty *</label>
            <select required value={fsForm.faculty} onChange={(e) => setFsForm({ ...fsForm, faculty: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Faculty</option>
              {facultyList.map((f) => <option key={f.faculty_id} value={f.faculty_id}>{f.faculty_name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Subject *</label>
            <select required value={fsForm.subject} onChange={(e) => setFsForm({ ...fsForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Subject</option>
              {subjects.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} — {s.subject_name}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Academic Year *</label>
              <select required value={fsForm.academic_year} onChange={(e) => setFsForm({ ...fsForm, academic_year: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Year</option>
                {years.map((y) => <option key={y.academic_year_id} value={y.academic_year_id}>{y.year_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester *</label>
              <select required value={fsForm.semester} onChange={(e) => setFsForm({ ...fsForm, semester: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Semester</option>
                {semesters.map((s) => <option key={s.semester_id} value={s.semester_id}>Sem {s.semester_number} ({s.year_name})</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFsModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Assign</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} message="Remove this record?" />
    </div>
  );
};
