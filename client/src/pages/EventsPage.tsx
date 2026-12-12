import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch } from "../lib/api";
import { eventImage, homeHeroImage } from "../lib/images";
import SkeletonRows from "../components/SkeletonRows";

interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsLeft: number;
}

const CATEGORIES = ["music", "conference", "sports", "comedy", "theatre", "food", "film"];
const FILTER_CHIPS = [
  { label: "All", value: "" },
  { label: "Music", value: "music" },
  { label: "Comedy", value: "comedy" },
  { label: "Food", value: "food" },
  { label: "Tech", value: "conference" },
  { label: "Theatre", value: "theatre" },
];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function categoryStrip(cat: string) {
  const map: Record<string, string> = {
    music: "strip-music", conference: "strip-conference", sports: "strip-sports",
    comedy: "strip-comedy", theatre: "strip-theatre", food: "strip-food", film: "strip-film",
  };
  return map[cat] ?? "strip-music";
}

function categoryChip(cat: string) {
  const map: Record<string, string> = {
    music: "chip chip-music", conference: "chip chip-conference", sports: "chip chip-sports",
    comedy: "chip chip-comedy", theatre: "chip chip-theatre", food: "chip chip-food", film: "chip chip-film",
  };
  return map[cat] ?? "chip";
}

function DateBadge({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <div className="date-badge">
      <span className="date-badge-month">{MONTHS[d.getMonth()]}</span>
      <span className="date-badge-day">{d.getDate()}</span>
    </div>
  );
}

function seatsColor(n: number) {
  if (n === 0) return "#dc2626";
  if (n <= 10) return "#d97706";
  return "#16a34a";
}

export default function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (search)   p.set("q", search);
    if (category) p.set("category", category);
    if (dateFrom) p.set("from", dateFrom);
    if (dateTo)   p.set("to", dateTo);
    try {
      setEvents(await apiFetch<Event[]>(`/events?${p}`));
    } finally {
      setLoading(false);
    }
  }, [search, category, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  function clearFilters() {
    setSearch(""); setCategory(""); setDateFrom(""); setDateTo("");
  }

  const hasFilters = !!(search || category || dateFrom || dateTo);

  return (
    <>
      {/* ── Hero band: full-bleed event photo ── */}
      <div className="hero-band" style={{ backgroundImage: `url(${homeHeroImage})` }}>
        <div className="hero-band-overlay" />
        <div className="hero-band-inner">
          <div className="hero-row">
            <div className="hero-text">
              <h1 className="hero-title">{S.events.pageTitle}</h1>
              <p className="hero-subtitle">{S.events.pageSubtitle}</p>
            </div>

          </div>
        </div>
      </div>

      {/* ── Search card overlapping hero ── */}
      <div className="search-card">
        <div className="search-card-inner">
          <div className="field" style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label className="field-label">{S.events.searchPlaceholder}</label>
            <input
              type="text"
              className="field-input"
              placeholder={S.events.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field" style={{ flex: "0 0 160px" }}>
            <label className="field-label">{S.events.categoryLabel}</label>
            <select
              className="field-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">{S.events.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ flex: "0 0 148px" }}>
            <label className="field-label">{S.events.dateFromLabel}</label>
            <input
              type="date"
              className="field-input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="field" style={{ flex: "0 0 148px" }}>
            <label className="field-label">{S.events.dateToLabel}</label>
            <input
              type="date"
              className="field-input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          {hasFilters && (
            <div className="field" style={{ flex: "0 0 auto", paddingTop: 18 }}>
              <button className="btn-secondary" onClick={clearFilters}>
                {S.events.noEventsAction}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Category filter chips ── */}
      <div className="page-container">
        <div className="filter-chips">
          {FILTER_CHIPS.map((f) => (
            <button
              key={f.value}
              className={`filter-chip${category === f.value ? " filter-chip-active" : ""}`}
              onClick={() => setCategory(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="page-container" style={{ paddingBottom: 64 }}>
        {!loading && (
          <p style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
            {events.length === 0
              ? "No events found"
              : `${events.length} event${events.length === 1 ? "" : "s"} found`}
          </p>
        )}

        {loading ? (
          <SkeletonRows rows={6} />
        ) : events.length === 0 ? (
          <div className="empty-state">
            <p>{S.events.noEvents}</p>
            <button className="btn-secondary" onClick={clearFilters}>
              {S.events.noEventsAction}
            </button>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          }}>
            {events.map((ev, index) => (
              <div key={ev.id} className="card event-card" style={{ cursor: "pointer", animationDelay: `${index * 60}ms` }}
                onClick={() => navigate(`/events/${ev.id}`)}>
                <div className="event-card-media">
                  <img src={eventImage(ev.category)} alt={ev.name} className="event-card-img" loading="lazy" />
                  <div className="event-card-overlay" />
                  <span className={`${categoryChip(ev.category)} event-card-pill`}>{ev.category}</span>
                  <DateBadge iso={ev.startsAt} />
                  <div className="event-card-caption">
                    <h3 className="event-card-title">{ev.name}</h3>
                    <p className="event-card-venue">{ev.venue}</p>
                  </div>
                </div>

                <div style={{ padding: "16px 16px 0" }}>
                  <p style={{ fontSize: 12, color: "#94a3b8" }}>
                    {new Date(ev.startsAt).toLocaleString(undefined, {
                      weekday: "short", month: "short", day: "numeric",
                      hour: "numeric", minute: "2-digit",
                    })}
                  </p>
                </div>

                {/* Footer */}
                <div style={{
                  marginTop: 16,
                  padding: "12px 16px 16px",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 16, fontWeight: 600, color: "#4f46e5", fontVariantNumeric: "tabular-nums" }}>
                      ${ev.price.toFixed(2)}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 500, color: seatsColor(ev.seatsLeft), fontVariantNumeric: "tabular-nums" }}>
                      {S.events.seatsLeft(ev.seatsLeft)}
                    </span>
                  </div>
                  <button
                    className={ev.seatsLeft > 0 ? "btn-primary" : "btn-secondary"}
                    disabled={ev.seatsLeft === 0}
                    style={{ width: "100%" }}
                    onClick={(e) => { e.stopPropagation(); navigate(`/events/${ev.id}`); }}
                  >
                    {ev.seatsLeft > 0 ? S.events.bookButton : S.events.soldOut}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
