import React, { useMemo, useState } from "react";
import { api, endpoints } from "../services/apiClient";
import { can } from "../utils/rolePermissions";

const presetItems = [
  "Chairs",
  "Tables",
  "Podium",
  "Whiteboard",
  "Projector Screen",
  "Extension Cord",
  "Microphone Stand",
  "Plastic Stools",
  "Folding Tables",
  "Sofa Sets",
  "Other"
];

const initialRequest = {
  eventName: "",
  eventDate: "",
  startTime: "",
  endTime: "",
  room: "",
  roomName: "",
  items: [
    { itemName: "Chairs", otherText: "", quantity: 1, specialInstructions: "" }
  ],
  additionalNotes: "",
  priority: "NORMAL"
};

function FurnitureRequestPage() {
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  const role = currentUser?.role;
  const [form, setForm] = useState(initialRequest);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  React.useEffect(() => {
    let active = true;
    setLoadingBookings(true);
    setErrorMessage(null);
    api
      .get(endpoints.bookings)
      .then((res) => {
        if (!active) return;
        const approved = Array.isArray(res.data)
          ? res.data.filter((booking) => booking.status === "APPROVED")
          : [];
        setBookings(approved);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err.response?.data?.error || err.message || "Unable to load bookings.");
      })
      .finally(() => {
        if (!active) return;
        setLoadingBookings(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const userBookings = useMemo(() => {
    if (!Array.isArray(bookings) || !currentUser) return [];
    const currentUserId = currentUser.id || currentUser._id;
    return bookings.filter((booking) => {
      if (booking.user?._id) {
        return booking.user._id === currentUserId;
      }
      return booking.user === currentUserId;
    });
  }, [bookings, currentUser]);

  const availableDates = useMemo(() => {
    return userBookings
      .filter((booking) => booking.bookingDate)
      .map((booking) => new Date(booking.bookingDate).toISOString().slice(0, 10));
  }, [userBookings]);

  const availableRoomsByDate = useMemo(() => {
    const map = {};
    userBookings.forEach((booking) => {
      if (!booking.bookingDate) return;
      const date = new Date(booking.bookingDate).toISOString().slice(0, 10);
      map[date] = map[date] || [];
      const roomId = booking.room?._id || booking.room;
      const roomName = booking.room?.roomName || booking.room;
      if (roomId && !map[date].some((room) => room.id === roomId)) {
        map[date].push({ id: roomId, name: roomName });
      }
    });
    return map;
  }, [userBookings]);

  const selectedRooms = availableRoomsByDate[form.eventDate] || [];

  const isFormValid = () => {
    const hasItems = Array.isArray(form.items) && form.items.length > 0;
    const allItemsValid = hasItems && form.items.every((item) => {
      const name = item.itemName === "Other" ? item.otherText?.trim() : item.itemName;
      return name && item.quantity >= 1;
    });

    return (
      form.eventName.trim() &&
      form.eventDate &&
      form.startTime &&
      form.endTime &&
      form.room &&
      allItemsValid &&
      new Date(`1970-01-01T${form.startTime}`) < new Date(`1970-01-01T${form.endTime}`)
    );
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (index, field, value) => {
    setForm((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      if (field === "itemName" && value !== "Other") {
        items[index].otherText = "";
      }
      return { ...prev, items };
    });
  };

  const addItemRow = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { itemName: "Chairs", otherText: "", quantity: 1, specialInstructions: "" }]
    }));
  };

  const removeItemRow = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index)
    }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const payload = {
      eventName: form.eventName.trim(),
      eventDate: form.eventDate,
      startTime: form.startTime,
      endTime: form.endTime,
      room: form.room,
      roomName: selectedRooms.find((room) => room.id === form.room)?.name || "",
      items: form.items.map((item) => ({
        itemName: item.itemName === "Other" ? item.otherText.trim() || "Other" : item.itemName,
        otherText: item.otherText,
        quantity: item.quantity,
        specialInstructions: item.specialInstructions.trim()
      })),
      additionalNotes: form.additionalNotes.trim(),
      priority: form.priority
    };

    try {
      await api.post(endpoints.equipmentRequestsCreate, payload);
      setSuccessMessage("Furniture request submitted successfully.");
      setForm(initialRequest);
      setShowConfirm(false);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || err.message || "Unable to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentUser || !(role === "ADMIN" || role === "FACULTY")) {
    return (
      <div>
        <header className="page-header">
          <h1 className="page-title">Resource Request</h1>
          <p className="page-lead">This page is only available to faculty and admin users.</p>
        </header>
        <div className="alert alert--error">Unauthorized access.</div>
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Furniture & Resource Request</h1>
        <p className="page-lead">Submit equipment and setup needs for your confirmed room booking.</p>
      </header>

      {errorMessage && (
        <div className="alert alert--error" role="alert">
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="alert alert--success" role="alert">
          {successMessage}
        </div>
      )}

      <div className="form-card">
        <div className="field">
          <label className="field__label" htmlFor="eventName">Event Name</label>
          <input
            id="eventName"
            className="field__input"
            type="text"
            value={form.eventName}
            onChange={(e) => handleFieldChange("eventName", e.target.value)}
            required
          />
        </div>

        <div className="field-row">
          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="eventDate">Event Date</label>
            <input
              id="eventDate"
              className="field__input"
              type="date"
              value={form.eventDate}
              onChange={(e) => {
                const value = e.target.value;
                if (value && availableDates.length > 0 && !availableDates.includes(value)) {
                  setErrorMessage("Please choose one of your confirmed approved booking dates.");
                  handleFieldChange("eventDate", "");
                  return;
                }
                setErrorMessage(null);
                handleFieldChange("eventDate", value);
              }}
              min={today}
              required
            />
            <small>
              {availableDates.length === 0
                ? "You have no confirmed approved bookings yet."
                : `Available dates: ${availableDates.join(", ")}`}
            </small>
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="room">Room Number</label>
            <select
              id="room"
              className="field__input"
              value={form.room}
              onChange={(e) => handleFieldChange("room", e.target.value)}
              required
              disabled={!selectedRooms.length}
            >
              <option value="">Select a room</option>
              {selectedRooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="startTime">Start Time</label>
            <input
              id="startTime"
              className="field__input"
              type="time"
              value={form.startTime}
              onChange={(e) => handleFieldChange("startTime", e.target.value)}
              required
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label className="field__label" htmlFor="endTime">End Time</label>
            <input
              id="endTime"
              className="field__input"
              type="time"
              value={form.endTime}
              onChange={(e) => handleFieldChange("endTime", e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <h2 className="section-title">Furniture & Equipment Requirements</h2>
          {form.items.map((item, index) => (
            <div key={index} className="field-row" style={{ alignItems: "flex-end", gap: "1rem" }}>
              <div className="field" style={{ flex: 2 }}>
                <label className="field__label">Item Name</label>
                <select
                  className="field__input"
                  value={item.itemName}
                  onChange={(e) => handleItemChange(index, "itemName", e.target.value)}
                >
                  {presetItems.map((preset) => (
                    <option key={preset} value={preset}>{preset}</option>
                  ))}
                </select>
                {item.itemName === "Other" && (
                  <input
                    className="field__input"
                    type="text"
                    placeholder="Enter item name"
                    value={item.otherText}
                    onChange={(e) => handleItemChange(index, "otherText", e.target.value)}
                    style={{ marginTop: "0.5rem" }}
                  />
                )}
              </div>

              <div className="field" style={{ flex: 1 }}>
                <label className="field__label">Quantity</label>
                <input
                  className="field__input"
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => handleItemChange(index, "quantity", Number(e.target.value))}
                />
              </div>

              <div className="field" style={{ flex: 2 }}>
                <label className="field__label">Special Instructions</label>
                <input
                  className="field__input"
                  type="text"
                  value={item.specialInstructions}
                  onChange={(e) => handleItemChange(index, "specialInstructions", e.target.value)}
                  placeholder="e.g. arrange in U-shape"
                />
              </div>

              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => removeItemRow(index)}
                disabled={form.items.length === 1}
                style={{ alignSelf: "flex-end", height: "2.6rem" }}
              >
                ✕
              </button>
            </div>
          ))}

          <button type="button" className="btn btn--secondary" onClick={addItemRow}>
            + Add Item
          </button>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="additionalNotes">Additional Notes</label>
          <textarea
            id="additionalNotes"
            className="field__input"
            rows="4"
            placeholder="Any setup instructions or special arrangements..."
            value={form.additionalNotes}
            onChange={(e) => handleFieldChange("additionalNotes", e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field__label">Priority Level</label>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <label className="radio-label">
              <input
                type="radio"
                name="priority"
                value="NORMAL"
                checked={form.priority === "NORMAL"}
                onChange={(e) => handleFieldChange("priority", e.target.value)}
              />
              Normal
            </label>
            <label className="radio-label">
              <input
                type="radio"
                name="priority"
                value="URGENT"
                checked={form.priority === "URGENT"}
                onChange={(e) => handleFieldChange("priority", e.target.value)}
              />
              Urgent
            </label>
          </div>
        </div>

        <div style={{ marginTop: "1.5rem" }}>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowConfirm(true)}
            disabled={!isFormValid() || submitting}
          >
            Submit Furniture Request
          </button>
        </div>
      </div>

      {showConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "white", borderRadius: "12px", width: "min(760px, 94%)", maxHeight: "90vh", overflowY: "auto", padding: "1.5rem" }}>
            <h2>Confirm Furniture Request</h2>
            <p>Review the details before submitting.</p>
            <div style={{ marginTop: "1rem", lineHeight: 1.5 }}>
              <p><strong>Event:</strong> {form.eventName}</p>
              <p><strong>Date:</strong> {form.eventDate}</p>
              <p><strong>Time:</strong> {form.startTime} - {form.endTime}</p>
              <p><strong>Room:</strong> {selectedRooms.find((room) => room.id === form.room)?.name || "—"}</p>
              <p><strong>Priority:</strong> {form.priority}</p>
              <p><strong>Items:</strong></p>
              <ul>
                {form.items.map((item, index) => (
                  <li key={index}>
                    {item.itemName === "Other" ? item.otherText || "Other" : item.itemName} x {item.quantity}
                    {item.specialInstructions ? ` — ${item.specialInstructions}` : ""}
                  </li>
                ))}
              </ul>
              {form.additionalNotes && (
                <p><strong>Notes:</strong> {form.additionalNotes}</p>
              )}
            </div>
            <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Confirm & Submit"}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {loadingBookings && (
        <p className="alert alert--loading">Loading your confirmed bookings…</p>
      )}
    </div>
  );
}

export default FurnitureRequestPage;
