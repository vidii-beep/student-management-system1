import React, { useEffect, useState } from "react";
import { Clock, MapPin, Plus, Trash2, User } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Faculty, FacultySubject, TimetableSlot } from "../types/models";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const TimetablePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [facultySubjects, setFacultySubjects] = useState<FacultySubject[]>([]);
  const [facultyFilter, setFacultyFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    faculty_subject: "",
    day_of_week: "Monday",
    start_time: "09:00",
    end_time: "10:00",
    classroom: "",
  });
  const [deleting, setDeleting] = useState<TimetableSlot | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, fRes, fsRes] = await Promise.all([
        apiClient.list<TimetableSlot>("timetable", { faculty: facultyFilter, page_size: 200 }),
        apiClient.list<Faculty>("faculty", { page_size: 100 }),
        apiClient.list<FacultySubject>("faculty-subjects", { page_size: 100 }),
      ]);
      setSlots(tRes.results);
      setFacultyList(fRes.results);
      setFacultySubjects(fsRes.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load timetable.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [facultyFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.create("timetable", {
        faculty_subject: Number(form.faculty_subject),
        day_of_week: form.day_of_week,
        start_time: form.start_time,
        end_time: form.end_time,
        classroom: form.classroom.trim() || null,
      });
      showToast("Timetable slot added.", "success");
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save slot.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("timetable", deleting.timetable_id);
      showToast("Slot removed.", "success");
      setDeleting(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot remove slot.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Weekly Timetable</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Class schedule powered by faculty-subject assignments
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Faculty</option>
            {facultyList.map((f) => (
              <option key={f.faculty_id} value={f.faculty_id}>
                {f.faculty_name}
              </option>
            ))}
          </select>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Class Slot
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {DAYS.map((day) => {
            const daySlots = slots
              .filter((s) => s.day_of_week === day)
              .sort((a, b) => a.start_time.localeCompare(b.start_time));
            return (
              <div
                key={day}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{day}</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {daySlots.length} {daySlots.length === 1 ? "class" : "classes"}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {daySlots.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No scheduled lectures</p>
                  ) : (
                    daySlots.map((slot) => (
                      <div
                        key={slot.timetable_id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {slot.subject_name}
                            </p>
                            <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                              {slot.subject_code} · {slot.course_name}
                            </p>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleting(slot)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {slot.classroom || "TBD"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {slot.faculty_name}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Timetable Slot">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Faculty &amp; Subject Assignment *</label>
            <select required value={form.faculty_subject} onChange={(e) => setForm({ ...form, faculty_subject: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Assignment</option>
              {facultySubjects.map((fs) => (
                <option key={fs.faculty_subject_id} value={fs.faculty_subject_id}>
                  {fs.faculty_name} — {fs.subject_name} ({fs.subject_code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Day of Week *</label>
              <select value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Classroom</label>
              <input value={form.classroom} onChange={(e) => setForm({ ...form, classroom: e.target.value })} placeholder="e.g. Room 101" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Start Time *</label>
              <input type="time" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">End Time *</label>
              <input type="time" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save Slot</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} message="Delete this timetable slot?" />
    </div>
  );
};
