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
      await apiFetch(`/bookings/${id}/cancel`, { method: "PATCH" });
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
    <main className="page-container">
      <PageHeader title={S.myBookings.pageTitle} subtitle={S.myBookings.pageSubtitle} />

      {error && <p className="msg-error mb-4">{error}</p>}

      {loading ? (
        <SkeletonRows rows={5} />
      ) : bookings.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-neutral-500 mb-3">{S.myBookings.noBookings}</p>
          <Link to="/events" className="btn-secondary">{S.myBookings.noBookingsAction}</Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>{S.myBookings.colEvent}</th>
                <th>{S.myBookings.colDate}</th>
                <th>{S.myBookings.colSeats}</th>
                <th>{S.myBookings.colPrice}</th>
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
                  <td>{new Date(b.event.startsAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</td>
                  <td>{b.seats}</td>
                  <td>${b.totalPrice.toFixed(2)}</td>
                  <td>
                    <span className={b.status === "confirmed" ? "text-green-700" : "text-neutral-400"}>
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
      )}
    </main>
  );
}
