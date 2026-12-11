import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import PageHeader from "../components/PageHeader";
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
  seatsLeft: number;
  totalSeats: number;
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    apiFetch<Event>(`/events/${id}`)
      .then(setEvent)
      .catch((err) => { if (err instanceof ApiError && err.status === 404) setNotFound(true); })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleBook() {
    if (!token) { navigate("/login"); return; }
    setError(""); setSuccess("");
    setBusy(true);
    try {
      await apiFetch("/bookings", {
        method: "POST",
        body: JSON.stringify({ eventId: Number(id), seats }),
      });
      setSuccess(S.eventDetail.bookingSuccess);
      setEvent((ev) => ev ? { ...ev, seatsLeft: ev.seatsLeft - seats } : ev);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(S.eventDetail.alreadyStarted);
      } else {
        setError(S.errors.generic);
      }
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="page-container"><SkeletonRows rows={8} /></main>;
  if (notFound) return (
    <main className="page-container">
      <PageHeader title={S.eventDetail.notFound} subtitle="" />
      <Link to="/events" className="btn-secondary">{S.eventDetail.backToEvents}</Link>
    </main>
  );

  const ev = event!;
  const started = new Date(ev.startsAt) <= new Date();

  return (
    <main className="page-container">
      <PageHeader title={ev.name} subtitle={S.eventDetail.pageSubtitle} />

      <Link to="/events" className="text-[13px] text-accent hover:underline mb-6 inline-block">
        {S.eventDetail.backToEvents}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-3">
          <table className="data-table">
            <tbody>
              <tr><th>Code</th><td>{ev.code}</td></tr>
              <tr><th>Category</th><td>{ev.category}</td></tr>
              <tr><th>Venue</th><td>{ev.venue}</td></tr>
              <tr><th>Starts</th><td>{new Date(ev.startsAt).toLocaleString()}</td></tr>
              <tr><th>Ends</th><td>{new Date(ev.endsAt).toLocaleString()}</td></tr>
              <tr><th>Price</th><td>${ev.price.toFixed(2)} per seat</td></tr>
              <tr><th>Seats left</th><td>{S.events.seatsLeft(ev.seatsLeft)}</td></tr>
            </tbody>
          </table>
          {ev.description && <p className="text-[13px] text-neutral-600 leading-relaxed">{ev.description}</p>}
        </div>

        <div className="border border-neutral-200 rounded-[6px] p-4 flex flex-col gap-4 self-start">
          {success && <p className="msg-success">{success}</p>}
          {error && <p className="msg-error">{error}</p>}
          {started && !success && <p className="msg-error">{S.eventDetail.alreadyStarted}</p>}

          {!started && !success && ev.seatsLeft > 0 && (
            <>
              <div className="field">
                <label htmlFor="seats" className="field-label">{S.eventDetail.seatsLabel}</label>
                <input
                  id="seats"
                  type="number"
                  min={1}
                  max={ev.seatsLeft}
                  className="field-input"
                  value={seats}
                  onChange={(e) => setSeats(Math.max(1, Math.min(ev.seatsLeft, Number(e.target.value))))}
                />
              </div>
              <p className="text-[14px] font-600 text-neutral-900">
                {S.eventDetail.totalPrice(seats * ev.price)}
              </p>
              <button className="btn-primary" disabled={busy} onClick={handleBook}>
                {busy ? S.eventDetail.confirming : S.eventDetail.confirmButton}
              </button>
            </>
          )}

          {ev.seatsLeft === 0 && !success && (
            <p className="text-[13px] text-neutral-500">{S.events.soldOut}</p>
          )}
        </div>
      </div>
    </main>
  );
}
