import { useState, useEffect, FormEvent } from "react";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import SkeletonRows from "../components/SkeletonRows";

interface Event {
  id: number;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: string;
  endsAt: string;
  price: number;
  totalSeats: number;
  seatsLeft: number;
}

type ModalMode = "create" | "edit" | "seats" | null;

const EMPTY_FORM = {
  code: "", name: "", description: "", venue: "", category: "",
  startsAt: "", endsAt: "", price: "", totalSeats: "",
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [addSeats, setAddSeats] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    apiFetch<Event[]>("/events")
      .then(setEvents)
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function openCreate() { setSelected(null); setForm(EMPTY_FORM); setError(""); setMode("create"); }
  function openEdit(ev: Event) {
    setSelected(ev);
    setForm({
      code: ev.code, name: ev.name, description: ev.description,
      venue: ev.venue, category: ev.category,
      startsAt: ev.startsAt.slice(0, 16), endsAt: ev.endsAt.slice(0, 16),
      price: String(ev.price), totalSeats: String(ev.totalSeats),
    });
    setError(""); setMode("edit");
  }
  function openSeats(ev: Event) { setSelected(ev); setAddSeats("1"); setError(""); setMode("seats"); }
  function closeModal() { setMode(null); setSelected(null); setError(""); }

  function field(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    const body = {
      ...form,
      price: Number(form.price),
      totalSeats: Number(form.totalSeats),
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
    };
    try {
      if (mode === "create") {
        await apiFetch("/events", { method: "POST", body: JSON.stringify(body) });
      } else {
        await apiFetch(`/events/${selected!.id}`, { method: "PATCH", body: JSON.stringify(body) });
      }
      closeModal(); load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : S.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSeats(e: FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await apiFetch(`/events/${selected!.id}/add-seats`, {
        method: "POST",
        body: JSON.stringify({ seats: Number(addSeats) }),
      });
      closeModal(); load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : S.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(ev: Event) {
    if (!window.confirm(S.admin.deleteConfirm)) return;
    try {
      await apiFetch(`/events/${ev.id}`, { method: "DELETE" });
      load();
    } catch { /* reload will reflect current state */ }
  }

  return (
    <>
      {/* Header band */}
      <div className="page-header-band">
        <div className="page-header-band-inner flex items-end justify-between">
          <div>
            <h1 className="page-title">{S.admin.pageTitle}</h1>
            <p className="page-subtitle">{S.admin.pageSubtitle}</p>
          </div>
          <button className="btn-primary" onClick={openCreate}>{S.admin.newEventButton}</button>
        </div>
      </div>

      <main className="page-container">
        {loading ? (
          <SkeletonRows rows={6} />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{S.admin.colCode}</th>
                    <th>{S.admin.colName}</th>
                    <th className="td-num">{S.admin.colDate}</th>
                    <th className="td-num">{S.admin.colSeats}</th>
                    <th className="td-num">{S.admin.colPrice}</th>
                    <th>{S.admin.colActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td className="font-500 text-neutral-700">{ev.code}</td>
                      <td>{ev.name}</td>
                      <td className="td-num text-neutral-500">
                        {new Date(ev.startsAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                      </td>
                      <td className="td-num">{ev.seatsLeft} / {ev.totalSeats}</td>
                      <td className="td-num">${ev.price.toFixed(2)}</td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn-secondary" onClick={() => openEdit(ev)}>{S.admin.editButton}</button>
                          <button className="btn-secondary" onClick={() => openSeats(ev)}>{S.admin.addSeatsButton}</button>
                          <button className="btn-danger" onClick={() => handleDelete(ev)}>{S.admin.deleteButton}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Modal */}
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40">
          <div className="card w-full max-w-lg mx-4 p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-[15px] font-600 text-neutral-900">
              {mode === "create" ? S.admin.newEventButton
                : mode === "edit" ? S.admin.editButton
                : S.admin.addSeatsButton}
            </h2>

            {error && <p className="msg-error">{error}</p>}

            {mode === "seats" ? (
              <form onSubmit={handleAddSeats} className="flex flex-col gap-4">
                <div className="field">
                  <label className="field-label">{S.admin.fields.addSeatsCount}</label>
                  <input type="number" min={1} className="field-input" value={addSeats}
                    onChange={(e) => setAddSeats(e.target.value)} />
                </div>
                <div className="flex gap-2 justify-end">
                  <button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? S.admin.saving : S.admin.saveButton}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSave} className="flex flex-col gap-3">
                {(["code", "name", "venue", "category"] as const).map((k) => (
                  <div key={k} className="field">
                    <label className="field-label">{S.admin.fields[k]}</label>
                    <input className="field-input" value={form[k]} onChange={field(k)} />
                  </div>
                ))}
                <div className="field">
                  <label className="field-label">{S.admin.fields.description}</label>
                  <textarea className="field-input h-20 resize-none py-2" value={form.description}
                    onChange={field("description")} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="field">
                    <label className="field-label">{S.admin.fields.startsAt}</label>
                    <input type="datetime-local" className="field-input" value={form.startsAt} onChange={field("startsAt")} />
                  </div>
                  <div className="field">
                    <label className="field-label">{S.admin.fields.endsAt}</label>
                    <input type="datetime-local" className="field-input" value={form.endsAt} onChange={field("endsAt")} />
                  </div>
                  <div className="field">
                    <label className="field-label">{S.admin.fields.price}</label>
                    <input type="number" min={0} step="0.01" className="field-input" value={form.price} onChange={field("price")} />
                  </div>
                  <div className="field">
                    <label className="field-label">{S.admin.fields.totalSeats}</label>
                    <input type="number" min={1} className="field-input" value={form.totalSeats} onChange={field("totalSeats")} />
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? S.admin.saving : S.admin.saveButton}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
