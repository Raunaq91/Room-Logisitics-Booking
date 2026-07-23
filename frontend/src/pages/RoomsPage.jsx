import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { api, endpoints } from "../services/apiClient";
import StatusBadge from "../components/StatusBadge.jsx";
import { can } from "../utils/rolePermissions";

function RoomsPage() {
  const { data: rooms, loading, error, refetch } = useFetch(endpoints.rooms);
  const { data: timeSlots } = useFetch(endpoints.timeslots);
  const { data: users } = useFetch(endpoints.users);
  const { data: complaints } = useFetch(endpoints.complaints);
  const { data: bookings } = useFetch(endpoints.bookings);
  const [seedLoading, setSeedLoading] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [csvLoading, setCsvLoading] = useState(false);
  const [deleteLoadingId, setDeleteLoadingId] = useState(null);
  const [migrateLoading, setMigrateLoading] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [addForm, setAddForm] = useState({
    roomName: "",
    roomType: "CLASSROOM",
    capacity: "",
    status: "AVAILABLE"
  });
  const [bookingForm, setBookingForm] = useState({
    userId: "",
    roomId: "",
    slot: "",
    purpose: "",
    bookingDate: new Date().toISOString().split('T')[0]
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  const currentUserId = currentUser?.id || currentUser?._id;
  const userRole = currentUser?.role;

  // Set userId for Faculty role
  useEffect(() => {
    if (userRole === "FACULTY" && currentUserId) {
      setBookingForm((f) => ({ ...f, userId: currentUserId }));
    }
  }, [userRole, currentUserId]);

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Rooms</h1>
        <p className="page-lead">
          Browse classrooms, labs, and auditoriums and their availability.
        </p>
      </header>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: "0.25rem" }}>Populate rooms</div>
            <div style={{ color: "#64748b", fontSize: "0.9rem" }}>
              Add sample data or create your own room entries.
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {can(userRole, "rooms", "WRITE") ? (
              <>
                <button
                  className="btn btn--primary"
                  onClick={async () => {
                    setSeedLoading(true);
                    try {
                      await api.post("/rooms/seed");
                      refetch();
                    } catch (e) {
                      alert(e?.response?.data?.error || e.message || "Seed failed");
                    } finally {
                      setSeedLoading(false);
                    }
                  }}
                  disabled={seedLoading}
                >
                  {seedLoading ? "Seeding…" : "Seed sample rooms"}
                </button>
                <button
                  className="btn"
                  style={{
                    background: "#fef3c7",
                    color: "#92400e",
                    padding: "0.5rem 1rem",
                    border: "none",
                    cursor: "pointer"
                  }}
                  onClick={async () => {
                    setMigrateLoading(true);
                    try {
                      const result = await api.post(endpoints.migrateRooms);
                      alert(`Migration complete! Updated ${result.data.modifiedCount} rooms from UNDER_MAINTENANCE to AVAILABLE.`);
                      refetch();
                    } catch (e) {
                      alert(e?.response?.data?.error || e.message || "Migration failed");
                    } finally {
                      setMigrateLoading(false);
                    }
                  }}
                  disabled={migrateLoading}
                >
                  {migrateLoading ? "Migrating…" : "Fix maintenance status"}
                </button>
              </>
            ) : (
              <span style={{ color: "#0f766e" }}>Read-only room access</span>
            )}
          </div>
        </div>

        {can(userRole, "rooms", "WRITE") ? (
          <div style={{ marginTop: "1rem", borderTop: "1px solid #e2e8f0", paddingTop: "1rem" }}>
            <div style={{ fontWeight: 700, marginBottom: "0.25rem" }}>Admin CSV import</div>
            <div style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: "0.75rem" }}>
              Upload CSV with headers: <code>roomName,roomType,capacity,status</code>.
            </div>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
              <input
                className="field__input"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                style={{ maxWidth: 360 }}
              />
              <button
                className="btn btn--primary"
                disabled={csvLoading || !csvFile}
                onClick={async () => {
                  if (!csvFile) {
                    alert("Please choose a CSV file");
                    return;
                  }
                  const formData = new FormData();
                  formData.append("file", csvFile);
                  setCsvLoading(true);
                  try {
                    const res = await api.post("/rooms/import-csv", formData, {
                      headers: { "Content-Type": "multipart/form-data" }
                    });
                    alert(
                      `CSV import complete. Created: ${res.data.created}, Skipped: ${res.data.skipped}`
                    );
                    setCsvFile(null);
                    refetch();
                  } catch (e) {
                    alert(
                      e?.response?.data?.error || e.message || "CSV import failed"
                    );
                  } finally {
                    setCsvLoading(false);
                  }
                }}
              >
                {csvLoading ? "Importing…" : "Import CSV"}
              </button>
              <a href="/rooms_template.csv" target="_blank" rel="noreferrer">
                Download template CSV
              </a>
            </div>
          </div>
        ) : null}

        {can(userRole, "rooms", "WRITE") ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem", marginTop: "1rem" }}>
            <div className="field">
              <label className="field__label" htmlFor="roomName">
                Room name
              </label>
              <input
                id="roomName"
                className="field__input"
                value={addForm.roomName}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, roomName: e.target.value }))
                }
                placeholder="e.g., Classroom 103"
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="roomType">
                Type
              </label>
              <select
                id="roomType"
                className="field__input"
                value={addForm.roomType}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, roomType: e.target.value }))
                }
              >
                <option value="CLASSROOM">CLASSROOM</option>
                <option value="LAB">LAB</option>
                <option value="AUDITORIUM">AUDITORIUM</option>
                <option value="BACK_GROUND">BACK_GROUND</option>
                <option value="FRONT_GROUND">FRONT_GROUND</option>
              </select>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="capacity">
                Capacity
              </label>
              <input
                id="capacity"
                className="field__input"
                type="number"
                value={addForm.capacity}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, capacity: e.target.value }))
                }
                placeholder="e.g., 45"
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="status">
                Status
              </label>
              <select
                id="status"
                className="field__input"
                value={addForm.status}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BOOKED">BOOKED</option>
              </select>
            </div>

            <div className="field" style={{ justifyContent: "flex-end" }}>
              <label className="field__label" style={{ opacity: 0 }}>Action</label>
              <button
                className="btn btn--primary"
                disabled={addLoading}
                onClick={async () => {
                  const payload = {
                    roomName: addForm.roomName.trim(),
                    roomType: addForm.roomType,
                    capacity: Number(addForm.capacity),
                    status: addForm.status
                  };

                  if (!payload.roomName) {
                    alert("Room name is required");
                    return;
                  }
                  if (!payload.capacity || Number.isNaN(payload.capacity)) {
                    alert("Valid capacity is required");
                    return;
                  }

                  setAddLoading(true);
                  try {
                    await api.post("/rooms/add", payload);
                    setAddForm({
                      roomName: "",
                      roomType: "CLASSROOM",
                      capacity: "",
                      status: "AVAILABLE"
                    });
                    refetch();
                  } catch (e) {
                    alert(e?.response?.data?.error || e.message || "Add room failed");
                  } finally {
                    setAddLoading(false);
                  }
                }}
              >
                {addLoading ? "Adding…" : "Add room"}
              </button>
            </div>
          </div>
        ) : (
          <p style={{ color: "#0f766e", fontSize: "0.95rem", marginTop: "1rem" }}>
            You do not have permission to manage rooms (add/edit/delete) in this account.
          </p>
        )}
      </div>

      {loading && (
        <p className="alert alert--loading">Loading rooms…</p>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          Failed to load rooms: {error.message}
        </div>
      )}

      {!loading && !error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Room name</th>
                <th>Type</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Booked Slots</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(rooms) && rooms.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">No rooms yet.</div>
                  </td>
                </tr>
              )}
              {Array.isArray(rooms) &&
                rooms.map((room, index) => (
                  <tr key={room._id || index}>
                    <td>{index + 1}</td>
                    <td>{room.roomName}</td>
                    <td>{room.roomType}</td>
                    <td>{room.capacity}</td>
                    <td>
                      <StatusBadge status={((room.availability?.status || room.status) === "UNDER MAINTENANCE") ? "AVAILABLE" : (room.availability?.status || room.status)} />
                      {Array.isArray(complaints) && complaints.filter(c => c.roomName === room.roomName && c.complaintStatus !== "RESOLVED").length > 0 && (
                        <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.5rem" }}>
                          <div style={{ fontWeight: 600, marginBottom: "0.25rem", color: "#dc2626" }}>Complaints:</div>
                          {complaints.filter(c => c.roomName === room.roomName && c.complaintStatus !== "RESOLVED").map((complaint, idx) => (
                            <div key={idx} style={{ marginBottom: "0.25rem", paddingLeft: "0.5rem", borderLeft: "2px solid #dc2626" }}>
                              <div><strong>{complaint.complaintInfo}</strong></div>
                              <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>Status: <span style={{ color: complaint.complaintStatus === "RESOLVED" ? "#10b981" : complaint.complaintStatus === "IN_PROGRESS" ? "#f59e0b" : "#ef4444" }}>{complaint.complaintStatus}</span></div>
                            </div>
                          ))}
                        </div>
                      )}
                      {Array.isArray(complaints) && complaints.filter(c => c.roomName === room.roomName && c.complaintStatus !== "RESOLVED").length === 0 && (
                        <div style={{ fontSize: "0.8rem", color: "#10b981", marginTop: "0.5rem" }}>
                          ✓ No complaints
                        </div>
                      )}
                      {room.availability?.bookedSlots?.length > 0 && (
                        <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
                          <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>Booked slots:</div>
                          {room.availability.bookedSlots.map((slot, idx) => (
                            <div key={`${slot.slot}-${slot.date}-${idx}`}>
                              {slot.slot} ({new Date(slot.date).toLocaleDateString()}) by {slot.user?.fullName || slot.user?.email || "Unknown"}
                              {slot.bookingStatus === "PENDING" ? " (Pending)" : ""}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      {(() => {
                        const now = new Date();
                        const roomBookings = Array.isArray(bookings) 
                          ? bookings.filter(b => {
                              if (b.room?._id !== room._id || b.status === "REJECTED") {
                                return false;
                              }
                              // Check if booking is in the future
                              const bookingDateTime = new Date(b.bookingDate);
                              const [hours, minutes] = b.slot.split('-')[0].split(':').map(Number);
                              bookingDateTime.setHours(hours, minutes, 0, 0);
                              return bookingDateTime >= now;
                            })
                          : [];
                        
                        if (roomBookings.length === 0) {
                          return <div style={{ fontSize: "0.8rem", color: "#10b981" }}>✓ No upcoming bookings</div>;
                        }
                        
                        return (
                          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>
                            {roomBookings.map((booking, idx) => (
                              <div key={booking._id || idx} style={{ marginBottom: "0.35rem", paddingBottom: "0.35rem", borderBottom: idx < roomBookings.length - 1 ? "1px solid #e2e8f0" : "none" }}>
                                <div style={{ fontWeight: 600, color: "#1e40af" }}>{booking.slot}</div>
                                <div>{booking.user?.fullName || booking.user?.email || "Unknown"}</div>
                                <div style={{ fontSize: "0.75rem", color: booking.status === "APPROVED" ? "#10b981" : "#f59e0b" }}>
                                  {new Date(booking.bookingDate).toLocaleDateString()} ({booking.status})
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </td>
                    <td>
                      {can(userRole, "rooms", "WRITE") ? (
                        <button
                          className="btn"
                          style={{
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "0.35rem 0.6rem",
                            fontSize: "0.8rem"
                          }}
                          disabled={deleteLoadingId === room._id}
                          onClick={async () => {
                            const ok = window.confirm(
                              `Remove room "${room.roomName}"?`
                            );
                            if (!ok) return;
                            setDeleteLoadingId(room._id);
                            try {
                              await api.delete(`/rooms/${room._id}`);
                              refetch();
                            } catch (e) {
                              alert(
                                e?.response?.data?.error ||
                                  e.message ||
                                  "Failed to remove room"
                              );
                            } finally {
                              setDeleteLoadingId(null);
                            }
                          }}
                        >
                          {deleteLoadingId === room._id ? "Removing..." : "Remove"}
                        </button>
                      ) : (
                        <span style={{ color: "#64748b", fontSize: "0.8rem" }}>No delete permission</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Booking Form */}
      <div className="card" style={{ marginTop: "2rem" }}>
        <h3 style={{ marginBottom: "1rem" }}>Book a Room</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
          {userRole !== "FACULTY" && (
            <div className="field">
              <label className="field__label" htmlFor="userSelect">
                User
              </label>
              <select
                id="userSelect"
                className="field__input"
                value={bookingForm.userId}
                onChange={(e) =>
                  setBookingForm((f) => ({ ...f, userId: e.target.value }))
                }
              >
                <option value="">Choose a user...</option>
                {Array.isArray(users) &&
                  users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.fullName} ({user.email})
                    </option>
                  ))}
              </select>
            </div>
          )}


          <div className="field">
            <label className="field__label" htmlFor="roomSelect">
              Select Room
            </label>
            <select
              id="roomSelect"
              className="field__input"
              value={bookingForm.roomId}
              onChange={(e) =>
                setBookingForm((f) => ({ ...f, roomId: e.target.value }))
              }
            >
              <option value="">Choose a room...</option>
              {Array.isArray(rooms) &&
                rooms.map((room) => {
                  const roomStatus = room.availability?.status || room.status;
                  const displayStatus = roomStatus === "UNDER MAINTENANCE" ? "AVAILABLE" : roomStatus;
                  return (
                    <option
                      key={room._id}
                      value={room._id}
                    >
                      {room.roomName} ({displayStatus})
                    </option>
                  );
                })}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="slotSelect">
              Time Slot
            </label>
            <select
              id="slotSelect"
              className="field__input"
              value={bookingForm.slot}
              onChange={(e) =>
                setBookingForm((f) => ({ ...f, slot: e.target.value }))
              }
            >
              <option value="">Choose a slot...</option>
              {Array.isArray(timeSlots) &&
                timeSlots.map((slot) => {
                  // Check if slot is in the past for today's date
                  const now = new Date();
                  const todayStr = new Date().toISOString().split('T')[0];
                  const isToday = bookingForm.bookingDate === todayStr;
                  let isSlotPassed = false;

                  if (isToday) {
                    const [hours, minutes] = slot.startTime.split(':').map(Number);
                    const slotTime = new Date();
                    slotTime.setHours(hours, minutes, 0, 0);
                    isSlotPassed = slotTime < now;
                  }

                  return (
                    <option
                      key={slot._id}
                      value={`${slot.startTime}-${slot.endTime}`}
                      disabled={isSlotPassed}
                    >
                      {slot.startTime} - {slot.endTime} {isSlotPassed ? "(Passed)" : ""}
                    </option>
                  );
                })}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="bookingDate">
              Date
            </label>
            <input
              id="bookingDate"
              className="field__input"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              value={bookingForm.bookingDate}
              onChange={(e) =>
                setBookingForm((f) => ({ 
                  ...f, 
                  bookingDate: e.target.value,
                  slot: "" // Reset slot when date changes
                }))
              }
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="purpose">
              Purpose
            </label>
            <input
              id="purpose"
              className="field__input"
              value={bookingForm.purpose}
              onChange={(e) =>
                setBookingForm((f) => ({ ...f, purpose: e.target.value }))
              }
              placeholder="e.g., Class, Meeting"
            />
          </div>

          <div className="field" style={{ justifyContent: "flex-end" }}>
            <label className="field__label" style={{ opacity: 0 }}>Action</label>
            <button
              className="btn btn--primary"
              disabled={bookingLoading || (userRole !== "FACULTY" && !bookingForm.userId) || !bookingForm.roomId || !bookingForm.slot || !bookingForm.purpose}
              onClick={async () => {
                // Validate that booking time is not in the past
                const now = new Date();
                const bookingDateTime = new Date(bookingForm.bookingDate);
                const [hours, minutes] = bookingForm.slot.split('-')[0].split(':').map(Number);
                bookingDateTime.setHours(hours, minutes, 0, 0);

                if (bookingDateTime < now) {
                  alert("Cannot book a room for a past date or time. Please select a future date and time.");
                  return;
                }

                setBookingLoading(true);
                try {
                  await api.post("/bookings/create", {
                    user: bookingForm.userId || currentUserId,
                    room: bookingForm.roomId,
                    slot: bookingForm.slot,
                    purpose: bookingForm.purpose,
                    bookingDate: bookingForm.bookingDate
                  });
                  alert("Booking request submitted successfully!");
                  setBookingForm({
                    userId: userRole === "FACULTY" ? currentUserId : "",
                    roomId: "",
                    slot: "",
                    purpose: "",
                    bookingDate: new Date().toISOString().split('T')[0]
                  });
                  refetch(); // Refresh rooms to show updated availability
                } catch (e) {
                  alert(e?.response?.data?.error || e.message || "Booking failed");
                } finally {
                  setBookingLoading(false);
                }
              }}
            >
              {bookingLoading ? "Booking…" : "Book Room"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoomsPage;
