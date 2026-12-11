import React, { useEffect, useState } from "react";
import { Calendar, MapPin, Pencil, Plus, Trash2, Trophy, Cpu, Sparkles } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Modal } from "../components/ui/Modal";
import FolderFloat from "../components/ui/FolderFloat";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { CampusEvent } from "../types/models";
import eventsBannerImg from "../assets/images/events-banner.jpg";
import sportsBannerImg from "../assets/images/sports-banner.jpg";
import techLabBannerImg from "../assets/images/tech-lab-banner.jpg";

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
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-xs dark:border-slate-800">
        <img
          src={eventsBannerImg}
          alt="University auditorium symposium"
          className="h-44 w-full object-cover opacity-55 sm:h-48"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/30" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:flex-row sm:items-end sm:p-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Campus Life &amp; Gatherings</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Campus Events</h1>
            <p className="mt-1 text-sm text-slate-200/90">Upcoming festivals, workshops, and institutional gatherings</p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm({ event_name: "", description: "", event_date: "", venue: "" });
                setModalOpen(true);
              }}
              className="mt-3 inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 sm:mt-0 sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Add Event
            </button>
          )}
        </div>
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

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-indigo-50/50 to-sky-50/70 p-5 dark:border-slate-800 dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><Sparkles className="h-5 w-5" /></span>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Find your campus community</h2><p className="text-sm text-slate-600 dark:text-slate-400">There’s more to campus life than the classroom.</p></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="group relative min-h-44 overflow-hidden rounded-xl bg-slate-900">
            <img src={sportsBannerImg} alt="Campus sports and student athletics" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-transparent" />
            <div className="relative flex h-full min-h-44 max-w-sm flex-col justify-end p-5 text-white"><Trophy className="mb-3 h-5 w-5 text-amber-300" /><h3 className="text-base font-bold">Sports &amp; recreation</h3><p className="mt-1 text-xs leading-relaxed text-white/80">Bring your energy, meet your team, and make every season count.</p></div>
          </div>
          <div className="group relative min-h-44 overflow-hidden rounded-xl bg-slate-900">
            <img src={techLabBannerImg} alt="Students exploring a modern technology lab" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-transparent" />
            <div className="relative flex h-full min-h-44 max-w-sm flex-col justify-end p-5 text-white"><Cpu className="mb-3 h-5 w-5 text-cyan-300" /><h3 className="text-base font-bold">Technology &amp; innovation</h3><p className="mt-1 text-xs leading-relaxed text-white/80">Discover workshops, creative projects, and hands-on learning.</p></div>
          </div>
        </div>
      </section>

      <section className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-white px-5 py-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:px-7">
        <div className="max-w-sm text-center sm:text-left">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-300">A little campus discovery</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Open a folder, find your next thing</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Hover or tap to explore activities around campus.</p>
        </div>
        <FolderFloat
          items={["Sports", "Tech lab", "Library", "Festivals"]}
          label="Campus life"
          trigger="hover"
          physics
          drift={0.35}
          closeOnSelect
          onSelect={(value) => showToast(`${value} selected`, "info")}
          folderColor="#312e81"
          frontColor="#4f46e5"
          itemColor="#ffffff"
          itemTextColor="#312e81"
          labelColor="#ffffff"
          width={190}
          height={132}
          spread={155}
          lift={24}
        />
      </section>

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
