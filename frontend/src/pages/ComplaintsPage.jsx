import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { api, endpoints } from "../services/apiClient";
import StatusBadge from "../components/StatusBadge.jsx";

function ComplaintsPage() {
  const { data: complaints, loading, error, refetch } = useFetch(endpoints.complaints);
  const { data: roomsData } = useFetch(endpoints.rooms);
  const [complaintInfo, setComplaintInfo] = useState("");
  const [roomName, setRoomName] = useState("");
  const [messageText, setMessageText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [priority, setPriority] = useState("Normal");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const getPriorityStyle = (priorityValue) => {
    switch (priorityValue) {
      case "Urgent":
        return { backgroundColor: "#fee2e2", color: "#b91c1c", border: "1px solid #fca5a5" };
      case "High":
        return { backgroundColor: "#ffedd5", color: "#c2410c", border: "1px solid #fdba74" };
      case "Normal":
        return { backgroundColor: "#fef3c7", color: "#a16207", border: "1px solid #fde68a" };
      default:
        return { backgroundColor: "#dcfce7", color: "#166534", border: "1px solid #86efac" };
    }
  };

  const getPriorityLabel = (priorityValue) => {
    switch (priorityValue) {
      case "Urgent":
        return "Urgent (<1 day)";
      case "High":
        return "High (1-2 days)";
      case "Normal":
        return "Normal (5d-1w)";
      default:
        return "Low (>1 week)";
    }
  };

  const handleSubmit = async () => {
    const trimmedInfo = complaintInfo.trim();
    const wordCount = trimmedInfo.split(/\s+/).filter(Boolean).length;

    if (!trimmedInfo) {
      setSubmitError("Complaint text is required.");
      return;
    }
    if (!roomName.trim()) {
      setSubmitError("Room name is required.");
      return;
    }
    if (wordCount > 100) {
      setSubmitError("Complaint must be 100 words or fewer.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append('complaintInfo', trimmedInfo);
      formData.append('roomName', roomName.trim());
      formData.append('messageText', messageText.trim());
      formData.append('priority', priority);
      photos.forEach((photo, index) => {
        formData.append('photos', photo);
      });

      await api.post(endpoints.equipmentFailureComplaint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setComplaintInfo("");
      setRoomName("");
      setMessageText("");
      setPhotos([]);
      setPriority("Normal");
      refetch();
    } catch (err) {
      setSubmitError(err.response?.data?.error || err.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Complaints</h1>
        <p className="page-lead">
          Track issues reported by rooms and logistics users.
        </p>
      </header>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <h3 style={{ marginBottom: "0.75rem" }}>Report Equipment Failure</h3>
        <p style={{ marginBottom: "1rem", color: "#475569" }}>
          Submit an equipment failure complaint in 100 words or fewer.
        </p>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div className="field">
            <label className="field__label" htmlFor="complaintInfo">
              Equipment failure details
            </label>
            <textarea
              id="complaintInfo"
              className="field__input"
              value={complaintInfo}
              onChange={(e) => setComplaintInfo(e.target.value)}
              placeholder="Describe the equipment issue in under 100 words"
              rows={4}
            />
            <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
              {complaintInfo.trim().split(/\s+/).filter(Boolean).length} / 100 words
            </p>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="roomName">
              Room
            </label>
            <select
              id="roomName"
              className="field__input"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              required
            >
              <option value="" disabled>
                Select room
              </option>
              {Array.isArray(roomsData) && roomsData.map((room) => (
                <option key={room._id || room.roomName} value={room.roomName}>
                  {room.roomName}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="messageText">
              Additional message (optional)
            </label>
            <input
              id="messageText"
              className="field__input"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Any extra information"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="photos">
              Upload photos (optional, max 5 images, 10MB each)
            </label>
            <input
              id="photos"
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setPhotos(Array.from(e.target.files))}
              className="field__input"
            />
            {photos.length > 0 && (
              <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
                {photos.length} file(s) selected
              </p>
            )}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="priority">
              Priority Level
            </label>
            <select
              id="priority"
              className="field__input"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="Low">Low - More than 1 week</option>
              <option value="Normal">Normal - 5 days to 1 week</option>
              <option value="High">High - 1 to 2 days</option>
              <option value="Urgent">Urgent - Less than 1 day</option>
            </select>
            <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
              Select a priority based on how soon the equipment needs to be fixed.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
              {[
                { label: "Urgent", color: "#b91c1c" },
                { label: "High", color: "#c2410c" },
                { label: "Normal", color: "#a16207" },
                { label: "Low", color: "#166534" }
              ].map((item) => (
                <span
                  key={item.label}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    fontSize: "0.8rem",
                    color: "#475569"
                  }}
                >
                  <span
                    style={{
                      width: "0.7rem",
                      height: "0.7rem",
                      borderRadius: "999px",
                      backgroundColor: item.color,
                      display: "inline-block"
                    }}
                  />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
          {submitError && (
            <div className="alert alert--error" role="alert">
              {submitError}
            </div>
          )}
          <button
            className="btn btn--primary"
            onClick={handleSubmit}
            disabled={submitting}
            style={{ width: "max-content" }}
          >
            {submitting ? "Submitting…" : "Submit Equipment Complaint"}
          </button>
        </div>
      </div>

      {loading && (
        <p className="alert alert--loading">Loading complaints…</p>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          Failed to load complaints: {error.message}
        </div>
      )}

      {!loading && !error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Full name</th>
                <th>Room</th>
                <th>Date of Complaint</th>
                <th>Info</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Message</th>
                <th>Photos</th>
                <th>Repaired Photos</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(complaints) && complaints.length === 0 && (
                <tr>
                  <td colSpan={10}>
                    <div className="empty-state">No complaints yet.</div>
                  </td>
                </tr>
              )}
              {Array.isArray(complaints) &&
                complaints.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <code style={{ fontSize: "0.8rem" }}>
                        {String(c._id).slice(0, 8)}…
                      </code>
                    </td>
                    <td>{c.user?.email || c.user}</td>
                    <td>{c.fullName || c.user?.fullName}</td>
                    <td>{c.roomName || "—"}</td>
                    <td>
                      {c.createdAt ? new Date(c.createdAt).toLocaleString() : "—"}
                    </td>
                    <td>{c.complaintInfo}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.25rem',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          ...getPriorityStyle(c.priority)
                        }}
                      >
                        <span
                          style={{
                            width: '0.7rem',
                            height: '0.7rem',
                            borderRadius: '999px',
                            backgroundColor: c.priority === 'Urgent' ? '#b91c1c' : c.priority === 'High' ? '#c2410c' : c.priority === 'Normal' ? '#a16207' : '#166534',
                            display: 'inline-block'
                          }}
                        />
                        {getPriorityLabel(c.priority)}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={c.complaintStatus} />
                    </td>
                    <td>{c.messageText}</td>
                    <td>
                      {c.photos && c.photos.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {c.photos.map((photo, index) => (
                            <img
                              key={index}
                              src={`http://localhost:3001${photo}`}
                              alt={`Complaint photo ${index + 1}`}
                              style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                            />
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {c.repairedPhotos && c.repairedPhotos.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {c.repairedPhotos.map((photo, index) => (
                            <img
                              key={index}
                              src={`http://localhost:3001${photo}`}
                              alt={`Repaired photo ${index + 1}`}
                              style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                            />
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ComplaintsPage;
