import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch } from "../lib/api";
import PageHeader from "../components/PageHeader";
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
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (category) params.set("category", category);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    try {
      const data = await apiFetch<Event[]>(`/events?${params}`);
      setEvents(data);
    } finally {
      setLoading(false);
    }
  }, [search, category, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  function clearFilters() {
    setSearch(""); setCategory(""); setDateFrom(""); setDateTo("");
  }

  const categories = ["music", "conference", "sports", "comedy", "theatre", "food", "film"];

  return (
    <main className="page-container">
      <PageHeader title={S.events.pageTitle} subtitle={S.events.pageSubtitle} />

      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder={S.events.searchPlaceholder}
          className="field-input max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input w-auto"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">{S.events.allCategories}</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <label className="field-label whitespace-nowrap">{S.events.dateFromLabel}</label>
          <input type="date" className="field-input w-auto" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <label className="field-label whitespace-nowrap">{S.events.dateToLabel}</label>
          <input type="date" className="field-input w-auto" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : events.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-neutral-500 mb-3">{S.events.noEvents}</p>
          <button className="btn-secondary" onClick={clearFilters}>{S.events.noEventsAction}</button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="border border-neutral-200 rounded-[6px] p-4 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-500 text-neutral-500 uppercase tracking-wide">{ev.category}</span>
                <span className="text-[11px] text-neutral-400">{ev.code}</span>
              </div>
              <p className="text-[15px] font-600 text-neutral-900 leading-snug">{ev.name}</p>
              <p className="text-[13px] text-neutral-500">{ev.venue}</p>
              <p className="text-[13px] text-neutral-500">
                {new Date(ev.startsAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </p>
              <div className="flex items-center justify-between mt-auto pt-2 border-t border-neutral-100">
                <div>
                  <span className="text-[14px] font-600 text-neutral-900">${ev.price.toFixed(2)}</span>
                  <span className="ml-2 text-[12px] text-neutral-400">{S.events.seatsLeft(ev.seatsLeft)}</span>
                </div>
                <button
                  className={ev.seatsLeft > 0 ? "btn-primary" : "btn-secondary"}
                  disabled={ev.seatsLeft === 0}
                  onClick={() => navigate(`/events/${ev.id}`)}
                >
                  {ev.seatsLeft > 0 ? S.events.bookButton : S.events.soldOut}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
