import React from "react";
import { useFetch } from "../hooks/useFetch";
import { api, endpoints } from "../services/apiClient";
import StatusBadge from "../components/StatusBadge.jsx";

function BookingsPage() {
  const { data: bookings, loading, error, refetch } = useFetch(endpoints.bookings);
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");

  const handleApprove = async (bookingId) => {
    try {
      await api.put(endpoints.approveBooking(bookingId));
      refetch(); // Refresh the bookings list
    } catch (err) {
      alert("Failed to approve booking: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDecline = async (bookingId) => {
    try {
      await api.put(endpoints.declineBooking(bookingId));
      refetch();
    } catch (err) {
      alert("Failed to decline booking: " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Bookings</h1>
        <p className="page-lead">
          Review requests, slots, and approval status.
        </p>
      </header>

      {loading && (
        <p className="alert alert--loading">Loading bookings…</p>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          Failed to load bookings: {error.message}
        </div>
      )}

      {!loading && !error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>User</th>
                <th>Room</th>
                <th>Slot</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Date</th>
                {currentUser?.role === "ADMIN" && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {Array.isArray(bookings) && bookings.length === 0 && (
                <tr>
                  <td colSpan={currentUser?.role === "ADMIN" ? 8 : 7}>
                    <div className="empty-state">No bookings yet.</div>
                  </td>
                </tr>
              )}
              {Array.isArray(bookings) &&
                bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <code style={{ fontSize: "0.8rem" }}>
                        {String(booking._id).slice(0, 8)}…
                      </code>
                    </td>
                    <td>{booking.user?.fullName || booking.user}</td>
                    <td>{booking.room?.roomName || booking.room}</td>
                    <td>{booking.slot}</td>
                    <td>{booking.purpose}</td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td>
                      {booking.bookingDate
                        ? new Date(booking.bookingDate).toLocaleDateString()
                        : "—"}
                    </td>
                    {currentUser?.role === "ADMIN" && (
                      <td>
                        {booking.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handleApprove(booking._id)}
                              className="btn btn--primary"
                              style={{ marginRight: "0.5rem" }}
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleDecline(booking._id)}
                              className="btn"
                              style={{ background: "#fee2e2", color: "#b91c1c" }}
                            >
                              Decline
                            </button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default BookingsPage;
