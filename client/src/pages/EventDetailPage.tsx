import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { eventImage } from "../lib/images";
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

interface BookingResponse {
  id: number;
  userId: number;
  eventId: number;
  seats: number;
  totalPrice: number;
  status: string;
  createdAt: string;
}

const CATEGORY_THEME: Record<string, { band: string; text: string }> = {
  music: { band: "#312e81", text: "#ffffff" },
  food: { band: "#fef3c7", text: "#78350f" },
  comedy: { band: "#4a1d3f", text: "#ffffff" },
  sports: { band: "#14532d", text: "#ffffff" },
  theatre: { band: "#4c1d24", text: "#ffffff" },
  film: { band: "#1e293b", text: "#ffffff" },
  conference: { band: "#134e4a", text: "#ffffff" },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CONFETTI_TX = ["26px", "-26px", "40px", "-40px", "16px", "-16px", "34px", "-34px", "12px", "-12px", "30px", "-30px"];
const CONFETTI_TY = ["-38px", "-38px", "-26px", "-26px", "-40px", "-40px", "-16px", "-16px", "-30px", "-30px", "-20px", "-20px"];


function EventDateBadge({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <div className="date-badge" style={{ marginRight: 10 }}>
      <span className="date-badge-month">{MONTHS[d.getMonth()]}</span>
      <span className="date-badge-day">{d.getDate()}</span>
    </div>
  );
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [notFound, setNotFound] = useState(false);
  // Raw ticket input kept as a string so it can be empty while typing
  const [seatsRaw, setSeatsRaw] = useState("1");
  const [seatsError, setSeatsError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successCard, setSuccessCard] = useState<{ seats: number; total: number } | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Declared before validateSeats is first called (line 71) so it is never
  // read while uninitialized. Re-evaluated every render once the event loads.
  const seatsLeft = event?.seatsLeft ?? 0;

  useEffect(() => {
    apiFetch<Event>(`/events/${id}`)
      .then(setEvent)
      .catch((err) => { if (err instanceof ApiError && err.status === 404) setNotFound(true); })
      .finally(() => {});
  }, [id]);

  useEffect(() => {
    return () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); };
  }, []);

  useEffect(() => {
    validateSeats(seatsRaw);
  }, [seatsRaw, seatsLeft]);

  // Guard every read of 'event' below: while it is still null and there is no
  // error to show, render the loading skeleton instead of dereferencing null.
  if (event === null && !error) {
    return (
      <>
        <div className="page-header-band"><div className="page-header-band-inner"><div className="h-6 w-48 bg-neutral-100 rounded animate-pulse" /></div></div>
        <main className="page-container"><SkeletonRows rows={8} /></main>
      </>
    );
  }

  const ev = event!;
  const cat = CATEGORY_THEME[ev.category];
  const bandColor = cat?.band ?? "#0f172a";
  const started = new Date(ev.startsAt) <= new Date();
  const seatsNum = seatsRaw ? Number(seatsRaw) : 0;
  const inRange = seatsNum >= 1 && seatsNum <= seatsLeft;

  function validateSeats(v: string) {
    if (v === "") { setSeatsError(""); return; }
    const n = Number(v);
    setSeatsError(n < 1 || n > seatsLeft ? S.eventDetail.seatsRange(seatsLeft) : "");
  }

  function setRaw(v: string) {
    setSeatsRaw(v.replace(/\D/g, ""));
  }

  function handleBlur() {
    let v = seatsRaw.replace(/\D/g, "");
    if (v === "") v = "1";
    let n = Number(v);
    if (n < 1) n = 1;
    if (n > seatsLeft) n = seatsLeft;
    setSeatsRaw(String(n));
    validateSeats(String(n));
  }

  function step(delta: number) {
    if (busy) return;
    const n = Math.min(Math.max(seatsNum + delta, 1), seatsLeft);
    setSeatsRaw(String(n));
    setSeatsError("");
  }

  async function handleBook() {
    if (!token) { navigate("/login"); return; }
    if (!inRange) return;
    setError("");
    setBusy(true);
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    try {
      const booking = await apiFetch<BookingResponse>(`/events/${id}/book`, {
        method: "POST",
        body: JSON.stringify({ tickets: seatsNum }),
      });
      setSuccessCard({ seats: booking.seats, total: booking.totalPrice });
      setEvent((cur) => cur ? { ...cur, seatsLeft: cur.seatsLeft - booking.seats } : cur);
      dismissTimer.current = setTimeout(dismissAndRefresh, 5000);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.status === 409 ? S.eventDetail.alreadyStarted : err.message);
      } else {
        setError(err instanceof Error ? err.message : S.errors.generic);
      }
    } finally {
      setBusy(false);
    }
  }

  function dismissAndRefresh() {
    setSuccessCard(null);
    apiFetch<Event>(`/events/${id}`)
      .then(setEvent)
      .catch(() => {});
  }

  if (notFound) return (
    <>
      <PageHeader title={S.eventDetail.notFound} bandColor={bandColor} />
      <main className="page-container">
        <Link to="/events" className="btn-secondary">{S.eventDetail.backToEvents}</Link>
      </main>
    </>
  );

  return (
    <>
      <main className="page-container">
        <Link to="/events" className="text-[13px] text-accent hover:underline mb-6 inline-block">
          {S.eventDetail.backToEvents}
        </Link>

        {successCard && (
          <div className="ticket-backdrop" onClick={dismissAndRefresh}>
            <div className="ticket-stub">
              <div className="ticket-glow" aria-hidden="true" />
              <div className="ticket-badge">
                <svg className="ticket-checkmark" viewBox="0 0 24 24">
                  <path d="M9 11.25 11.5 13.75l2.75-2.75" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 className="ticket-title">{S.eventDetail.bookingSuccess}</h2>
              <p className="ticket-name">{ev.name}</p>
              <div className="ticket-divider" aria-hidden="true" />
              <div className="ticket-panel">
                <div className="ticket-col">
                  <span className="ticket-label">Seats</span>
                  <span className="ticket-value">{successCard.seats}</span>
                </div>
                <div className="ticket-col total">
                  <span className="ticket-label">Total</span>
                  <span className="ticket-value">${successCard.total.toFixed(2)}</span>
                </div>
              </div>
              <button className="btn-view" onClick={() => { dismissAndRefresh(); navigate("/my-bookings"); }}>
                {S.eventDetail.viewBookings}
              </button>
              <button className="btn-done" onClick={dismissAndRefresh}>Done</button>
              <div className="confetti" aria-hidden="true">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className="confetti-dot" style={{ "--tx": CONFETTI_TX[i], "--ty": CONFETTI_TY[i] } as any} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="event-detail-wrap">
          <div className="event-detail-left">
            <div className="event-hero-band">
              <img src={eventImage(ev.category)} alt={ev.name} className="event-hero-img" />
              <div className="event-hero-overlay" />
              <div className="event-hero-content">
                <div className="event-hero-row">
                  <div className="event-hero-text">
                    <div className="event-hero-category">{ev.category}</div>
                    <h1 className="event-hero-title">{ev.name}</h1>
                    <div className="event-hero-meta">
                      <EventDateBadge iso={ev.startsAt} />
                      <span className="event-hero-when">
                        {new Date(ev.startsAt).toLocaleString(undefined, {
                          weekday: "short", month: "short", day: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="event-hero-subtitle">{S.eventDetail.pageSubtitle}</p>
                  </div>
                </div>
              </div>
            </div>

            {ev.description && (
              <section className="about-section">
                <h2 className="about-title">About</h2>
                <p className="about-text">{ev.description}</p>
              </section>
            )}

            <div className="card detail-card">
            <table className="data-table">
              <tbody>
                <tr><th className="w-32">Code</th><td>{ev.code}</td></tr>
                <tr><th>Category</th><td className="capitalize">{ev.category}</td></tr>
                <tr><th>Venue</th><td>{ev.venue}</td></tr>
                <tr><th>Starts</th><td className="td-num">{new Date(ev.startsAt).toLocaleString()}</td></tr>
                <tr><th>Ends</th><td className="td-num">{new Date(ev.endsAt).toLocaleString()}</td></tr>
                <tr><th>Price</th><td className="td-num">${ev.price.toFixed(2)} per seat</td></tr>
                <tr><th>Seats left</th><td className="td-num">{ev.seatsLeft} / {ev.totalSeats}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="event-detail-right">
          {/* Booking panel */}
          <div className="card p-5 flex flex-col gap-4 self-start">
            {error && <p className="msg-error">{error}</p>}
            {started && !successCard && <p className="msg-error">{S.eventDetail.alreadyStarted}</p>}

            {!started && !successCard && ev.seatsLeft > 0 && (
              <>
                <div className="field">
                  <label htmlFor="seats" className="field-label">{S.eventDetail.seatsLabel}</label>
                  <div className="stepper">
                    <button
                      className="stepper-btn"
                      disabled={busy || seatsNum <= 1}
                      onClick={() => step(-1)}
                      aria-label="Decrease seats"
                    >
                      -
                    </button>
                    <input
                      id="seats"
                      type="text"
                      inputMode="numeric"
                      className="stepper-input"
                      value={seatsRaw}
                      onChange={(e) => setRaw(e.target.value)}
                      onBlur={handleBlur}
                    />
                    <button
                      className="stepper-btn"
                      disabled={busy || !inRange}
                      onClick={() => step(1)}
                      aria-label="Increase seats"
                    >
                      +
                    </button>
                  </div>
                  {seatsError && <span className="field-error">{seatsError}</span>}
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] text-neutral-500">Total</span>
                  <span className="text-[16px] font-600 text-neutral-900 tabular-nums">
                    ${(seatsNum * ev.price).toFixed(2)}
                  </span>
                </div>
                <div className="text-[12px] text-neutral-500 mt-1">
                  {ev.price.toFixed(2)} × {seatsNum} = ${(seatsNum * ev.price).toFixed(2)}
                </div>
                <button
                  className="btn-primary w-full"
                  disabled={busy || !inRange}
                  onClick={handleBook}
                >
                  {busy ? S.eventDetail.confirming : S.eventDetail.confirmButton}
                </button>
              </>
            )}

            {ev.seatsLeft === 0 && !successCard && (
              <p className="text-[13px] text-neutral-500 text-center py-2">{S.events.soldOut}</p>
            )}
          </div>
        </div>
        </div>
      </main>
    </>
  );
}

