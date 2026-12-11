import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Course, Department, Semester, Subject } from "../types/models";

export const CoursesSubjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [tab, setTab] = useState<"courses" | "subjects">("courses");
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState({ course_name: "", course_code: "", department: "", duration_years: "4" });

  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({ subject_name: "", subject_code: "", course: "", semester: "", credits: "4" });

  const [deleting, setDeleting] = useState<{ type: "courses" | "subjects"; id: number; name: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, sRes, dRes, semRes] = await Promise.all([
        apiClient.list<Course>("courses", { search: tab === "courses" ? search : "", page_size: 100 }),
        apiClient.list<Subject>("subjects", { search: tab === "subjects" ? search : "", page_size: 100 }),
        apiClient.list<Department>("departments", { page_size: 100 }),
        apiClient.list<Semester>("semesters", { page_size: 100 }),
      ]);
      setCourses(cRes.results);
      setSubjects(sRes.results);
      setDepartments(dRes.results);
      setSemesters(semRes.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load curriculum data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [tab, search]);

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        course_name: courseForm.course_name.trim(),
        course_code: courseForm.course_code.trim() || null,
        department: courseForm.department ? Number(courseForm.department) : null,
        duration_years: Number(courseForm.duration_years),
      };
      if (editingCourse) {
        await apiClient.update("courses", editingCourse.course_id, payload);
        showToast("Course updated.", "success");
      } else {
        await apiClient.create("courses", payload);
        showToast("Course created.", "success");
      }
      setCourseModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save course.", "error");
    }
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        subject_name: subjectForm.subject_name.trim(),
        subject_code: subjectForm.subject_code.trim() || null,
        course: subjectForm.course ? Number(subjectForm.course) : null,
        semester: subjectForm.semester ? Number(subjectForm.semester) : null,
        credits: Number(subjectForm.credits),
      };
      if (editingSubject) {
        await apiClient.update("subjects", editingSubject.subject_id, payload);
        showToast("Subject updated.", "success");
      } else {
        await apiClient.create("subjects", payload);
        showToast("Subject created.", "success");
      }
      setSubjectModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save subject.", "error");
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

  const courseCols: ColumnDef<Course>[] = [
    { key: "course_code", header: "Code", render: (c) => <span className="font-mono text-xs font-semibold text-indigo-600">{c.course_code || "—"}</span> },
    { key: "course_name", header: "Course Name", render: (c) => <span className="font-semibold">{c.course_name}</span> },
    { key: "department_name", header: "Department", render: (c) => <span className="text-xs">{c.department_name || "—"}</span> },
    { key: "duration_years", header: "Duration", render: (c) => <span className="text-xs">{c.duration_years} Years</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (c: Course) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourse(c);
                    setCourseForm({
                      course_name: c.course_name,
                      course_code: c.course_code || "",
                      department: c.department ? String(c.department) : "",
                      duration_years: String(c.duration_years),
                    });
                    setCourseModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "courses", id: c.course_id, name: c.course_name })}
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

  const subjectCols: ColumnDef<Subject>[] = [
    { key: "subject_code", header: "Code", render: (s) => <span className="font-mono text-xs font-semibold text-indigo-600">{s.subject_code || "—"}</span> },
    { key: "subject_name", header: "Subject Name", render: (s) => <span className="font-semibold">{s.subject_name}</span> },
    { key: "course_name", header: "Course", render: (s) => <span className="text-xs">{s.course_name || "—"}</span> },
    { key: "semester_number", header: "Semester", render: (s) => <span className="text-xs">{s.semester_number ? `Sem ${s.semester_number}` : "—"}</span> },
    { key: "credits", header: "Credits", render: (s) => <span className="tabular-nums text-xs font-medium">{s.credits}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (s: Subject) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubject(s);
                    setSubjectForm({
                      subject_name: s.subject_name,
                      subject_code: s.subject_code || "",
                      course: s.course ? String(s.course) : "",
                      semester: s.semester ? String(s.semester) : "",
                      credits: String(s.credits),
                    });
                    setSubjectModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "subjects", id: s.subject_id, name: s.subject_name })}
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Courses &amp; Subjects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Degree programs and semester curriculum</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => setTab("courses")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "courses" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Courses ({courses.length})
            </button>
            <button type="button" onClick={() => setTab("subjects")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "subjects" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Subjects ({subjects.length})
            </button>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (tab === "courses") {
                  setEditingCourse(null);
                  setCourseForm({ course_name: "", course_code: "", department: "", duration_years: "4" });
                  setCourseModal(true);
                } else {
                  setEditingSubject(null);
                  setSubjectForm({ subject_name: "", subject_code: "", course: "", semester: "", credits: "4" });
                  setSubjectModal(true);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {tab === "courses" ? "Add Course" : "Add Subject"}
            </button>
          )}
        </div>
      </div>

      {tab === "courses" ? (
        <DataTable columns={courseCols} data={courses} loading={loading} getRowKey={(c) => c.course_id} search={search} onSearchChange={setSearch} searchPlaceholder="Search courses..." />
      ) : (
        <DataTable columns={subjectCols} data={subjects} loading={loading} getRowKey={(s) => s.subject_id} search={search} onSearchChange={setSearch} searchPlaceholder="Search subjects..." />
      )}

      <Modal open={courseModal} onClose={() => setCourseModal(false)} title={editingCourse ? "Edit Course" : "Add Course"}>
        <form onSubmit={saveCourse} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course Name *</label>
            <input required value={courseForm.course_name} onChange={(e) => setCourseForm({ ...courseForm, course_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course Code</label>
              <input value={courseForm.course_code} onChange={(e) => setCourseForm({ ...courseForm, course_code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Duration (Years) *</label>
              <input type="number" min={1} required value={courseForm.duration_years} onChange={(e) => setCourseForm({ ...courseForm, duration_years: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Department</label>
            <select value={courseForm.department} onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Department</option>
              {departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCourseModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title={editingSubject ? "Edit Subject" : "Add Subject"}>
        <form onSubmit={saveSubject} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Subject Name *</label>
            <input required value={subjectForm.subject_name} onChange={(e) => setSubjectForm({ ...subjectForm, subject_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Subject Code</label>
              <input value={subjectForm.subject_code} onChange={(e) => setSubjectForm({ ...subjectForm, subject_code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Credits *</label>
              <input type="number" min={1} required value={subjectForm.credits} onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course</label>
              <select value={subjectForm.course} onChange={(e) => setSubjectForm({ ...subjectForm, course: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Course</option>
                {courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester</label>
              <select value={subjectForm.semester} onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Semester</option>
                {semesters.map((sem) => <option key={sem.semester_id} value={sem.semester_id}>Sem {sem.semester_number} ({sem.year_name})</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubjectModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} message={deleting ? `Delete "${deleting.name}"?` : ""} />
    </div>
  );
};
