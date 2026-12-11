import React, { useEffect, useState } from "react";
import { Calendar, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { CampusEvent } from "../types/models";

export const EventsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CampusEvent | null>(null);
  const [form, setForm] = useState({ event_name: "", description: "", event_date: "", venue: "" });
  const [deleting, setDeleting] = useState<CampusEvent | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.list<CampusEvent>("events", { page_size: 100 });
      setEvents(res.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load events.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        event_name: form.event_name.trim(),
        description: form.description.trim() || null,
        event_date: form.event_date,
        venue: form.venue.trim() || null,
      };
      if (editing) {
        await apiClient.update("events", editing.event_id, payload);
        showToast("Event updated.", "success");
      } else {
        await apiClient.create("events", payload);
        showToast("Event created.", "success");
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save event.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("events", deleting.event_id);
      showToast("Event deleted.", "success");
      setDeleting(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete event.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Campus Events</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Upcoming festivals, workshops, and institutional gatherings</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ event_name: "", description: "", event_date: "", venue: "" });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Event
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No events scheduled.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div key={ev.event_id} className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                    <Calendar className="h-3.5 w-3.5" />
                    {ev.event_date}
                  </span>
                  {ev.venue && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.venue}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{ev.event_name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {ev.description || "Details will be announced soon."}
                </p>
              </div>
              {isAdmin && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(ev);
                      setForm({
                        event_name: ev.event_name,
                        description: ev.description || "",
                        event_date: ev.event_date,
                        venue: ev.venue || "",
                      });
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(ev)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Event" : "Create Event"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Event Name *</label>
            <input required value={form.event_name} onChange={(e) => setForm({ ...form, event_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Event Date *</label>
              <input type="date" required value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Venue</label>
              <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save Event</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} message={deleting ? `Delete event "${deleting.event_name}"?` : ""} />
    </div>
  );
};
