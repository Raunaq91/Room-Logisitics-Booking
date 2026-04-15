import React, { useState, useEffect } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { api, endpoints } from "../services/apiClient";

function CalendarPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [currentView, setCurrentView] = useState("dayGridMonth");

  // Generate distinct colors for rooms
  const getRoomColor = (roomId) => {
    const colors = [
      "#4f46e5", // indigo
      "#059669", // emerald
      "#dc2626", // red
      "#d97706", // amber
      "#7c3aed", // violet
      "#0891b2", // cyan
      "#be123c", // rose
      "#0d9488", // teal
      "#7c2d12", // orange
      "#1e40af", // blue
    ];
    const index = roomId.charCodeAt(0) % colors.length;
    return colors[index];
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await api.get(endpoints.bookings);
      setBookings(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const events = bookings
    .map((booking) => {
      if (!booking || !booking.room || !booking.slot || !booking.bookingDate) {
        return null;
      }

      const startDate = new Date(booking.bookingDate);
      const [startHour, startMin] = booking.slot.split("-")[0].split(":");
      const [endHour, endMin] = booking.slot.split("-")[1].split(":");

      const start = new Date(startDate);
      start.setHours(parseInt(startHour, 10), parseInt(startMin, 10));

      const end = new Date(startDate);
      end.setHours(parseInt(endHour, 10), parseInt(endMin, 10));

      return {
        id: booking._id,
        title: `${booking.room.roomName || "Unknown Room"} - ${booking.user?.fullName || "Unknown User"}`,
        start,
        end,
        extendedProps: {
          booking,
        },
        backgroundColor: getRoomColor(booking.room._id || ""),
        borderColor: getRoomColor(booking.room._id || ""),
      };
    })
    .filter(Boolean)
    .filter((event) => {
      const isPast = event.end <= new Date();
      const isFacultyPending =
        event.extendedProps.booking.status === "PENDING" &&
        event.extendedProps.booking.user?.role === "FACULTY";

      return !isPast && !isFacultyPending;
    });

  const handleEventClick = (info) => {
    setSelectedEvent(info.event.extendedProps.booking);
  };

  const closeModal = () => {
    setSelectedEvent(null);
  };

  if (loading) {
    return (
      <div>
        <header className="page-header">
          <h1 className="page-title">Calendar</h1>
          <p className="page-lead">Visual booking calendar</p>
        </header>
        <p className="alert alert--loading">Loading calendar…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <header className="page-header">
          <h1 className="page-title">Calendar</h1>
          <p className="page-lead">Visual booking calendar</p>
        </header>
        <div className="alert alert--error" role="alert">
          Failed to load bookings: {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Calendar</h1>
        <p className="page-lead">Visual booking calendar</p>
      </header>

      <div className="calendar-container">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={currentView}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          events={events}
          eventClick={handleEventClick}
          height="auto"
        />
      </div>

      {selectedEvent && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2>Booking Details</h2>
              <button className="modal__close" onClick={closeModal}>
                ×
              </button>
            </div>
            <div className="modal__body">
              <p><strong>Room:</strong> {selectedEvent.room.roomName}</p>
              <p><strong>Booked by:</strong> {selectedEvent.user.fullName}</p>
              <p><strong>Slot:</strong> {selectedEvent.slot}</p>
              <p><strong>Date:</strong> {new Date(selectedEvent.bookingDate).toLocaleDateString()}</p>
              <p><strong>Purpose:</strong> {selectedEvent.purpose}</p>
              <p><strong>Status:</strong> {selectedEvent.status}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CalendarPage;