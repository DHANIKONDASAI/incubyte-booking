import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import PageHeader from "../components/PageHeader";
import SkeletonRows from "../components/SkeletonRows";

interface Booking {
  id: number;
  seats: number;
  totalPrice: number;
  status: string;
  event: { id: number; name: string; startsAt: string };
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Booking[]>("/bookings/mine")
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  async function handleCancel(id: number) {
    setError("");
    setCancelling(id);
    try {
      await apiFetch(`/bookings/${id}/cancel`, { method: "POST" });
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(S.errors.conflict);
      } else {
        setError(S.errors.generic);
      }
    } finally {
      setCancelling(null);
    }
  }

  return (
    <>
      <PageHeader title={S.myBookings.pageTitle} subtitle={S.myBookings.pageSubtitle} />

      <main className="page-container">
        {error && <p className="msg-error mb-4">{error}</p>}

        {loading ? (
          <SkeletonRows rows={5} />
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <p>{S.myBookings.noBookings}</p>
            <Link to="/events" className="btn-secondary">{S.myBookings.noBookingsAction}</Link>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{S.myBookings.colEvent}</th>
                    <th className="td-num">{S.myBookings.colDate}</th>
                    <th className="td-num">{S.myBookings.colSeats}</th>
                    <th className="td-num">{S.myBookings.colPrice}</th>
                    <th>{S.myBookings.colStatus}</th>
                    <th>{S.myBookings.colActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link to={`/events/${b.event.id}`} className="text-accent hover:underline">
                          {b.event.name}
                        </Link>
                      </td>
                      <td className="td-num text-neutral-500">
                        {new Date(b.event.startsAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                      </td>
                      <td className="td-num">{b.seats}</td>
                      <td className="td-num">${b.totalPrice.toFixed(2)}</td>
                      <td>
                        <span className={b.status === "confirmed"
                          ? "text-[12px] font-500 text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded"
                          : "text-[12px] font-500 text-neutral-400 bg-neutral-50 border border-border px-2 py-0.5 rounded"
                        }>
                          {b.status === "confirmed" ? S.myBookings.statusConfirmed : S.myBookings.statusCancelled}
                        </span>
                      </td>
                      <td>
                        {b.status === "confirmed" && (
                          <button
                            className="btn-danger"
                            disabled={cancelling === b.id}
                            onClick={() => handleCancel(b.id)}
                          >
                            {cancelling === b.id ? S.myBookings.cancelling : S.myBookings.cancelButton}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
