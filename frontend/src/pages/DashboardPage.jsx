import React, { useEffect, useState } from "react";
import { api, endpoints } from "../services/apiClient";

function DashboardPage() {
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  const [stats, setStats] = useState({
    rooms: 0,
    bookings: 0
  });
  const [bookings, setBookings] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    Promise.all([api.get(endpoints.rooms), api.get(endpoints.bookings)])
      .then(([roomsRes, bookingsRes]) => {
        if (!isMounted) return;

        const roomsCount = Array.isArray(roomsRes.data) ? roomsRes.data.length : 0;
        const bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];

        const upcoming = bookings.filter((booking) => {
          const bookingDate = booking.bookingDate ? new Date(booking.bookingDate) : null;
          if (!bookingDate || bookingDate <= new Date()) {
            return false;
          }

          const roomType = booking.room?.roomType;
          const roomCapacity = Number(booking.room?.capacity || 0);
          const isLargeEvent = roomCapacity > 100;
          const isSpecialRoom = ["AUDITORIUM", "FRONT_GROUND", "BACK_GROUND"].includes(roomType);
          const daysUntilBooking = (bookingDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
          const isBookedMoreThan14DaysOut = isSpecialRoom && daysUntilBooking >= 14;

          return isLargeEvent || isBookedMoreThan14DaysOut;
        });

        setStats({
          rooms: roomsCount,
          bookings: bookings.length
        });
        setBookings(bookings);
        setUpcomingEvents(upcoming);
      })
      .catch((err) => {
        if (isMounted) setError(err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser?.role !== "FACULTY") {
      setReminders([]);
      return;
    }

    const getStartDateTime = (booking) => {
      if (!booking.bookingDate || !booking.slot) return null;
      const bookingDate = new Date(booking.bookingDate);
      const startTime = booking.slot.split("-")[0]?.trim();
      const [hours, minutes] = startTime.split(":").map(Number);
      if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
      const result = new Date(bookingDate);
      result.setHours(hours, minutes, 0, 0);
      return result;
    };

    const isOwnedBooking = (booking) => {
      const userId = currentUser?.id || currentUser?._id;
      if (!userId) return false;
      return (
        String(booking.user?._id || booking.user) === String(userId)
      );
    };

    const computeReminders = () => {
      const now = new Date();

      const upcomingReminders = bookings
        .filter((booking) => isOwnedBooking(booking) && booking.status === "APPROVED")
        .map((booking) => {
          const startDate = getStartDateTime(booking);
          if (!startDate) return null;
          const diffMs = startDate.getTime() - now.getTime();
          if (diffMs <= 0 || diffMs > 24 * 60 * 60 * 1000) return null;

          const minutesRemaining = Math.ceil(diffMs / (1000 * 60));
          const isOneHourReminder = diffMs <= 60 * 60 * 1000;
          const reminderType = isOneHourReminder ? "1 hour" : "24 hours";
          const timeLabel = isOneHourReminder
            ? `${minutesRemaining} minute${minutesRemaining === 1 ? "" : "s"}`
            : `${Math.ceil(minutesRemaining / 60)} hour${Math.ceil(minutesRemaining / 60) === 1 ? "" : "s"}`;

          return {
            ...booking,
            startDate,
            reminderType,
            timeLabel
          };
        })
        .filter(Boolean);

      setReminders(upcomingReminders);
    };

    computeReminders();
    const intervalId = window.setInterval(computeReminders, 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [bookings, currentUser]);

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-lead">
          Quick snapshot of rooms and bookings across campus.
        </p>
      </header>

      {loading && (
        <p className="alert alert--loading">Loading overview…</p>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          Failed to load stats: {error.message}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-card__label">Total rooms</div>
              <div className="stat-card__value">{stats.rooms}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Total bookings</div>
              <div className="stat-card__value">{stats.bookings}</div>
            </div>
          </div>

          {currentUser?.role === "FACULTY" && (
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <h2 style={{ marginBottom: "1rem" }}>Lecture reminders</h2>
              {reminders.length === 0 ? (
                <div className="alert alert--info">
                  No lecture reminders for the next 24 hours.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Course / Room</th>
                        <th>Slot</th>
                        <th>Lecture date</th>
                        <th>Reminder</th>
                        <th>Starts in</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reminders.map((lecture) => (
                        <tr key={lecture._id}>
                          <td>{lecture.room?.roomName || lecture.room || lecture.course || "Lecture"}</td>
                          <td>{lecture.slot || "—"}</td>
                          <td>{lecture.startDate ? lecture.startDate.toLocaleString() : "—"}</td>
                          <td>{lecture.reminderType === "1 hour" ? "1 hour reminder" : "24 hour reminder"}</td>
                          <td>{lecture.timeLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <div className="card" style={{ marginTop: "1.5rem" }}>
            <h2 style={{ marginBottom: "1rem" }}>Upcoming events</h2>
            {upcomingEvents.length === 0 ? (
              <div className="alert alert--info">No upcoming events meet the dashboard criteria.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Room</th>
                      <th>Slot</th>
                      <th>Event date</th>
                      <th>Booked by</th>
                      <th>Room type</th>
                      <th>Room capacity</th>
                      <th>Criteria</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingEvents.map((event) => {
                      const bookingDate = event.bookingDate ? new Date(event.bookingDate) : null;
                      const roomType = event.room?.roomType;
                      const roomCapacity = Number(event.room?.capacity || 0);
                      const isLargeEvent = roomCapacity > 100;
                      const isSpecialRoom = ["AUDITORIUM", "FRONT_GROUND", "BACK_GROUND"].includes(roomType);
                      const daysUntilBooking = bookingDate ? Math.ceil((bookingDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
                      const criteria = isLargeEvent
                        ? ">100 students"
                        : isSpecialRoom
                        ? `Special room booked ${daysUntilBooking} days ahead`
                        : "";

                      return (
                        <tr key={event._id}>
                          <td>{event.room?.roomName || event.room}</td>
                          <td>{event.slot || "—"}</td>
                          <td>{bookingDate ? bookingDate.toLocaleDateString() : "—"}</td>
                          <td>{event.user?.fullName || event.user?.email || "Unknown"}</td>
                          <td>{roomType || "—"}</td>
                          <td>{roomCapacity || "—"}</td>
                          <td>{criteria}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: "1.5rem" }}>
            <h2 style={{ marginBottom: "1rem" }}>All room bookings</h2>
            {bookings.length === 0 ? (
              <div className="alert alert--info">No room bookings available.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Room name</th>
                      <th>Room type</th>
                      <th>Capacity</th>
                      <th>Booking date</th>
                      <th>Time slot</th>
                      <th>Booked by</th>
                      <th>Purpose</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => {
                      const bookingDate = booking.bookingDate ? new Date(booking.bookingDate) : null;
                      const statusColor = {
                        "APPROVED": "#10b981",
                        "PENDING": "#f59e0b",
                        "REJECTED": "#ef4444"
                      };

                      return (
                        <tr key={booking._id}>
                          <td>{booking.room?.roomName || "—"}</td>
                          <td>{booking.room?.roomType || "—"}</td>
                          <td>{booking.room?.capacity || "—"}</td>
                          <td>{bookingDate ? bookingDate.toLocaleDateString() : "—"}</td>
                          <td>{booking.slot || "—"}</td>
                          <td>{booking.user?.fullName || booking.user?.email || "Unknown"}</td>
                          <td>{booking.purpose || "—"}</td>
                          <td>
                            <span 
                              style={{
                                display: "inline-block",
                                padding: "0.25rem 0.75rem",
                                borderRadius: "0.25rem",
                                backgroundColor: statusColor[booking.status] || "#6b7280",
                                color: "white",
                                fontSize: "0.875rem",
                                fontWeight: "500"
                              }}
                            >
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default DashboardPage;
