import React, { useEffect, useState } from "react";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Examination, GradingTier, MarksRecord, Semester, Student, Subject } from "../types/models";

export const ExaminationsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";
  const canEditMarks = user?.role === "Admin" || user?.role === "Faculty";

  const [tab, setTab] = useState<"marks" | "exams">("marks");
  const [exams, setExams] = useState<Examination[]>([]);
  const [marks, setMarks] = useState<MarksRecord[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [gradingScale, setGradingScale] = useState<GradingTier[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("");

  const [examModal, setExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Examination | null>(null);
  const [examForm, setExamForm] = useState({ examination_name: "", subject: "", semester: "", examination_date: "", total_marks: "30" });

  const [marksModal, setMarksModal] = useState(false);
  const [editingMark, setEditingMark] = useState<MarksRecord | null>(null);
  const [marksForm, setMarksForm] = useState({ student: "", examination: "", marks_obtained: "", grade: "" });

  const [scaleOpen, setScaleOpen] = useState(false);
  const [deleting, setDeleting] = useState<{ type: "examinations" | "marks"; id: number } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [eRes, mRes, subRes, semRes, scale] = await Promise.all([
        apiClient.list<Examination>("examinations", { page_size: 100 }),
        apiClient.list<MarksRecord>("marks", { search, examination: examFilter, page_size: 200 }),
        apiClient.list<Subject>("subjects", { page_size: 100 }),
        apiClient.list<Semester>("semesters", { page_size: 100 }),
        apiClient.getGradingScale(),
      ]);
      setExams(eRes.results);
      setMarks(mRes.results);
      setSubjects(subRes.results);
      setSemesters(semRes.results);
      setGradingScale(scale);
      if (canEditMarks) {
        const stuRes = await apiClient.list<Student>("students", { page_size: 200 });
        setStudents(stuRes.results);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load examinations.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, examFilter]);

  const computeLocalGradePreview = (obtainedStr: string, examIdStr: string) => {
    const ex = exams.find((e) => String(e.examination_id) === examIdStr);
    const total = Number(ex?.total_marks || 0);
    const obtained = Number(obtainedStr);
    if (!total || Number.isNaN(obtained)) return "";
    const pct = (obtained / total) * 100;
    return gradingScale.find((t) => pct >= t.min_percentage)?.grade || "F";
  };

  const saveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        examination_name: examForm.examination_name.trim(),
        subject: Number(examForm.subject),
        semester: Number(examForm.semester),
        examination_date: examForm.examination_date || null,
        total_marks: Number(examForm.total_marks),
      };
      if (editingExam) {
        await apiClient.update("examinations", editingExam.examination_id, payload);
        showToast("Examination updated.", "success");
      } else {
        await apiClient.create("examinations", payload);
        showToast("Examination created.", "success");
      }
      setExamModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save examination.", "error");
    }
  };

  const saveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedExam = exams.find((ex) => String(ex.examination_id) === marksForm.examination);
    const obtained = Number(marksForm.marks_obtained);
    const total = Number(selectedExam?.total_marks ?? 0);
    if (selectedExam && obtained > total) {
      showToast(`Marks obtained (${obtained}) cannot exceed total marks (${total}).`, "error");
      return;
    }
    try {
      const payload: Record<string, unknown> = {
        student: Number(marksForm.student),
        examination: Number(marksForm.examination),
        marks_obtained: obtained,
      };
      if (marksForm.grade.trim()) payload.grade = marksForm.grade.trim();

      if (editingMark) {
        await apiClient.update("marks", editingMark.marks_id, payload);
        showToast("Marks updated.", "success");
      } else {
        await apiClient.create("marks", payload);
        showToast("Marks recorded.", "success");
      }
      setMarksModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save marks.", "error");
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

  const marksCols: ColumnDef<MarksRecord>[] = [
    { key: "roll_number", header: "Roll No.", render: (m) => <span className="font-mono text-xs font-semibold text-indigo-600">{m.roll_number}</span> },
    { key: "student_name", header: "Student", render: (m) => <span className="font-medium">{m.student_name}</span> },
    { key: "examination_name", header: "Examination", render: (m) => <span className="text-xs font-medium">{m.examination_name}</span> },
    { key: "subject_name", header: "Subject", render: (m) => <span className="text-xs">{m.subject_code || m.subject_name}</span> },
    {
      key: "marks_obtained",
      header: "Score",
      render: (m) => (
        <span className="tabular-nums text-sm font-semibold">
          {m.marks_obtained} <span className="text-xs font-normal text-slate-400">/ {m.total_marks}</span>
        </span>
      ),
    },
    { key: "percentage", header: "%", render: (m) => <span className="tabular-nums text-xs">{m.percentage ?? 0}%</span> },
    { key: "grade", header: "Grade", render: (m) => <StatusBadge label={m.grade || "-"} /> },
    ...(canEditMarks
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (m: MarksRecord) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMark(m);
                    setMarksForm({
                      student: String(m.student || ""),
                      examination: String(m.examination || ""),
                      marks_obtained: String(m.marks_obtained),
                      grade: m.grade || "",
                    });
                    setMarksModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setDeleting({ type: "marks", id: m.marks_id })}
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

  const examCols: ColumnDef<Examination>[] = [
    { key: "examination_name", header: "Examination", render: (e) => <span className="font-semibold">{e.examination_name}</span> },
    { key: "subject_name", header: "Subject", render: (e) => <span className="text-xs">{e.subject_name} ({e.subject_code})</span> },
    { key: "semester_number", header: "Semester", render: (e) => <span className="text-xs">Sem {e.semester_number}</span> },
    { key: "examination_date", header: "Date", render: (e) => <span className="tabular-nums text-xs">{e.examination_date || "TBD"}</span> },
    { key: "total_marks", header: "Total Marks", render: (e) => <span className="tabular-nums text-xs font-semibold">{e.total_marks}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (e: Examination) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingExam(e);
                    setExamForm({
                      examination_name: e.examination_name,
                      subject: String(e.subject || ""),
                      semester: String(e.semester || ""),
                      examination_date: e.examination_date || "",
                      total_marks: String(e.total_marks),
                    });
                    setExamModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "examinations", id: e.examination_id })}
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Examinations &amp; Results</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Schedules, score entry, validation, and explicit grading</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScaleOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Info className="h-4 w-4 text-indigo-600" />
            Grading Scale
          </button>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => setTab("marks")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "marks" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Results ({marks.length})
            </button>
            <button type="button" onClick={() => setTab("exams")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "exams" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Schedule ({exams.length})
            </button>
          </div>
          {tab === "marks" && canEditMarks && (
            <button
              type="button"
              onClick={() => {
                setEditingMark(null);
                setMarksForm({ student: "", examination: "", marks_obtained: "", grade: "" });
                setMarksModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Enter Marks
            </button>
          )}
          {tab === "exams" && isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingExam(null);
                setExamForm({ examination_name: "", subject: "", semester: "", examination_date: "", total_marks: "30" });
                setExamModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Exam
            </button>
          )}
        </div>
      </div>

      {tab === "marks" ? (
        <DataTable
          columns={marksCols}
          data={marks}
          loading={loading}
          getRowKey={(m) => m.marks_id}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search student name or roll no..."
          filters={
            <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
              <option value="">All Examinations</option>
              {exams.map((ex) => <option key={ex.examination_id} value={ex.examination_id}>{ex.examination_name}</option>)}
            </select>
          }
        />
      ) : (
        <DataTable columns={examCols} data={exams} loading={loading} getRowKey={(e) => e.examination_id} />
      )}

      {/* Grading Scale Modal */}
      <Modal open={scaleOpen} onClose={() => setScaleOpen(false)} title="Explicit Grading Configuration" size="sm">
        <div className="space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Grades are automatically derived from the percentage scored relative to each examination&apos;s total marks:
          </p>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {gradingScale.map((t) => (
              <div key={t.grade} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div className="flex items-center gap-2.5">
                  <StatusBadge label={t.grade} />
                  <span className="text-xs text-slate-600 dark:text-slate-300">{t.label}</span>
                </div>
                <span className="tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200">
                  &ge; {t.min_percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={examModal} onClose={() => setExamModal(false)} title={editingExam ? "Edit Examination" : "Create Examination"}>
        <form onSubmit={saveExam} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Examination Name *</label>
            <input required value={examForm.examination_name} onChange={(e) => setExamForm({ ...examForm, examination_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Subject *</label>
              <select required value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Subject</option>
                {subjects.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} — {s.subject_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester *</label>
              <select required value={examForm.semester} onChange={(e) => setExamForm({ ...examForm, semester: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Semester</option>
                {semesters.map((s) => <option key={s.semester_id} value={s.semester_id}>Sem {s.semester_number} ({s.year_name})</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Examination Date</label>
              <input type="date" value={examForm.examination_date} onChange={(e) => setExamForm({ ...examForm, examination_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Total Marks *</label>
              <input type="number" step="0.01" min="1" required value={examForm.total_marks} onChange={(e) => setExamForm({ ...examForm, total_marks: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExamModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={marksModal} onClose={() => setMarksModal(false)} title={editingMark ? "Edit Marks" : "Enter Student Marks"}>
        <form onSubmit={saveMarks} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Examination *</label>
            <select required value={marksForm.examination} onChange={(e) => setMarksForm({ ...marksForm, examination: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Examination</option>
              {exams.map((ex) => <option key={ex.examination_id} value={ex.examination_id}>{ex.examination_name} (Max {ex.total_marks})</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Student *</label>
            <select required value={marksForm.student} onChange={(e) => setMarksForm({ ...marksForm, student: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.student_id} value={s.student_id}>{s.roll_number} — {s.first_name} {s.last_name}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Marks Obtained *</label>
              <input type="number" step="0.01" min="0" required value={marksForm.marks_obtained} onChange={(e) => setMarksForm({ ...marksForm, marks_obtained: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Grade (Auto: {computeLocalGradePreview(marksForm.marks_obtained, marksForm.examination) || "—"})
              </label>
              <input value={marksForm.grade} onChange={(e) => setMarksForm({ ...marksForm, grade: e.target.value })} placeholder="Leave blank to auto-calculate" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMarksModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save Marks</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} message="Delete this record?" />
    </div>
  );
};
