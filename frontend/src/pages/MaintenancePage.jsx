import React, { useMemo, useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { api, endpoints } from "../services/apiClient";
import StatusBadge from "../components/StatusBadge";
import { can } from "../utils/rolePermissions";

function MaintenancePage() {
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  const role = currentUser?.role;
  const canResolveComplaints = role === "ADMIN" || role === "MAINTENANCE";
  const { data: complaints, loading, error, refetch } = useFetch(endpoints.complaints);
  const { data: equipmentRequests, loading: loadingRequests, error: errorRequests, refetch: refetchRequests } = useFetch(endpoints.equipmentRequests);
  const [activeTab, setActiveTab] = useState("ALL");
  const [notification, setNotification] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [showDelayModal, setShowDelayModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [delayReason, setDelayReason] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [repairedPhotos, setRepairedPhotos] = useState([]);

  const tabs = [
    { id: "ALL", label: "All" },
    { id: "OPEN", label: "Open" },
    { id: "IN_PROGRESS", label: "In Progress" },
    { id: "RESOLVED", label: "Completed" }
  ];

  const filteredComplaints = useMemo(() => {
    if (!Array.isArray(complaints)) return [];
    return activeTab === "ALL"
      ? complaints
      : complaints.filter((item) => item.complaintStatus === activeTab);
  }, [complaints, activeTab]);

  const handleResolve = (complaint) => {
    setSelectedComplaint(complaint);
    setDelayReason("");
    setWordCount(0);
    setRepairedPhotos([]);
    setShowDelayModal(true);
  };

  const handleDelayReasonChange = (e) => {
    const text = e.target.value;
    setDelayReason(text);
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    setWordCount(words);
  };

  const isDelayRequired = () => {
    if (!selectedComplaint?.createdAt) return false;
    const createdAt = new Date(selectedComplaint.createdAt);
    const now = new Date();
    return now - createdAt > 24 * 60 * 60 * 1000;
  };

  const handleEquipmentRequestAction = async (requestId, action) => {
    try {
      setUpdatingId(requestId);
      const endpoint = action === "accept"
        ? endpoints.equipmentRequestsAccept(requestId)
        : endpoints.equipmentRequestsReject(requestId);
      await api.put(endpoint, { responseMessage: action === "accept" ? "Accepted by maintenance" : "Rejected by maintenance" });
      setNotification({ type: "success", message: `Request ${action === "accept" ? "accepted" : "rejected"}.` });
      refetchRequests();
    } catch (err) {
      setNotification({ type: "error", message: err.response?.data?.error || err.message || "Unable to update request." });
    } finally {
      setUpdatingId(null);
    }
  };

  const submitResolve = async () => {
    setNotification(null);
    setUpdatingId(selectedComplaint?._id);

    const required = isDelayRequired();
    if (required && !delayReason.trim()) {
      setNotification({ type: "error", message: "Please provide a delay reason for complaints resolved after more than one day." });
      return;
    }

    if (repairedPhotos.length === 0) {
      setNotification({ type: "error", message: "Please upload at least one repaired photo." });
      return;
    }

    try {
      const formData = new FormData();
      formData.append('complaintStatus', 'RESOLVED');
      formData.append('delayReason', delayReason.trim());
      repairedPhotos.forEach((photo, index) => {
        formData.append('repairedPhotos', photo);
      });

      await api.patch(endpoints.complaintStatus(selectedComplaint._id), formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setNotification({ type: "success", message: "Complaint marked completed." });
      setShowDelayModal(false);
      setDelayReason("");
      setRepairedPhotos([]);
      refetch();
    } catch (err) {
      const message = err.response?.data?.error || err.message || "Unable to update complaint.";
      setNotification({ type: "error", message });
    } finally {
      setUpdatingId(null);
    }
  };

  if (!can(role, "maintenance", "READ")) {
    return (
      <div>
        <header className="page-header">
          <h1 className="page-title">Maintenance</h1>
          <p className="page-lead">
            This page is reserved for maintenance staff.
          </p>
        </header>
        <div className="alert alert--error">Unauthorized access.</div>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-title">Maintenance Staff Dashboard</h1>
        <p className="page-lead">
          Review maintenance complaints, track progress, and mark requests as completed.
        </p>
      </header>

      <div className="toolbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={
              tab.id === activeTab ? "btn btn--secondary" : "btn btn--ghost"
            }
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notification && (
        <div
          className={
            notification.type === "success"
              ? "alert alert--success"
              : "alert alert--error"
          }
          role="alert"
        >
          {notification.message}
        </div>
      )}

      {loading && (
        <p className="alert alert--loading">Loading maintenance complaints…</p>
      )}
      {error && (
        <div className="alert alert--error" role="alert">
          Failed to load complaints: {error.message}
        </div>
      )}

      {!loading && !error && (
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Requester</th>
                <th>Room</th>
                <th>Issue</th>
                <th>Raised On</th>
                <th>Status</th>
                <th>Resolved On</th>
                <th>Resolved By</th>
                <th>Reason for Delay</th>
                <th>Photos</th>
                <th>Repaired Photos</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(filteredComplaints) && filteredComplaints.length === 0 && (
                <tr>
                  <td colSpan={12}>
                    <div className="empty-state">No maintenance complaints found.</div>
                  </td>
                </tr>
              )}
              {Array.isArray(filteredComplaints) &&
                filteredComplaints.map((complaint) => (
                  <tr key={complaint._id}>
                    <td>
                      <code style={{ fontSize: "0.8rem" }}>
                        {String(complaint._id).slice(0, 8)}…
                      </code>
                    </td>
                    <td>{complaint.user?.fullName || complaint.fullName || "Unknown"}</td>
                    <td>{complaint.roomName}</td>
                    <td>{complaint.complaintInfo}</td>
                    <td>
                      {complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      <StatusBadge status={complaint.complaintStatus} />
                    </td>
                    <td>
                      {complaint.resolvedAt ? new Date(complaint.resolvedAt).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      {complaint.resolvedBy?.email || "—"}
                    </td>
                    <td style={{ maxWidth: "250px", wordBreak: "break-word" }}>
                      {complaint.delayReason || "—"}
                    </td>
                    <td>
                      {complaint.photos && complaint.photos.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                          {complaint.photos.map((photo, index) => (
                            <img
                              key={index}
                              src={`http://localhost:3001${photo}`}
                              alt={`Complaint photo ${index + 1}`}
                              style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '2px' }}
                            />
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {complaint.repairedPhotos && complaint.repairedPhotos.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                          {complaint.repairedPhotos.map((photo, index) => (
                            <img
                              key={index}
                              src={`http://localhost:3001${photo}`}
                              alt={`Repaired photo ${index + 1}`}
                              style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '2px' }}
                            />
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {complaint.complaintStatus !== "RESOLVED" ? (
                        canResolveComplaints ? (
                          <button
                            type="button"
                            className="btn btn--primary"
                            disabled={updatingId === complaint._id}
                            onClick={() => handleResolve(complaint)}
                          >
                            {updatingId === complaint._id ? "Updating…" : "Mark completed"}
                          </button>
                        ) : (
                          <span className="badge badge--neutral">No action</span>
                        )
                      ) : (
                        <span className="badge badge--success">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <section style={{ marginTop: "2rem" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, fontSize: "1.25rem" }}>Equipment Requests</h2>
            <p className="page-lead" style={{ margin: 0 }}>Review and process furniture/resource requests from faculty and admin.</p>
          </div>
        </header>

        {loadingRequests && (
          <p className="alert alert--loading">Loading equipment requests…</p>
        )}
        {errorRequests && (
          <div className="alert alert--error" role="alert">
            Failed to load equipment requests: {errorRequests.message}
          </div>
        )}
        {!loadingRequests && !errorRequests && (
          <div className="table-wrap" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Event</th>
                  <th>Requested By</th>
                  <th>Room</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Notes</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(equipmentRequests) && equipmentRequests.length === 0 && (
                  <tr>
                    <td colSpan={11}>
                      <div className="empty-state">No equipment requests found.</div>
                    </td>
                  </tr>
                )}
                {Array.isArray(equipmentRequests) && equipmentRequests.map((request) => (
                  <tr key={request._id}>
                    <td><code style={{ fontSize: "0.8rem" }}>{String(request._id).slice(0, 8)}…</code></td>
                    <td>{request.eventName}</td>
                    <td>{request.requestedByName || request.requestedBy?.fullName || request.requestedByEmail}</td>
                    <td>{request.roomName || request.room?.roomName}</td>
                    <td>{request.eventDate ? new Date(request.eventDate).toLocaleDateString() : "—"}</td>
                    <td>{request.startTime} - {request.endTime}</td>
                    <td>{request.priority}</td>
                    <td><StatusBadge status={request.status} /></td>
                    <td style={{ maxWidth: "220px", wordBreak: "break-word" }}>
                      <ul style={{ paddingLeft: "1rem", margin: 0 }}>
                        {request.items?.map((item, idx) => (
                          <li key={idx}>
                            {item.itemName} x {item.quantity}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>{request.additionalNotes || "—"}</td>
                    <td>
                      {request.status === "PENDING" ? (
                        <>
                          <button
                            type="button"
                            className="btn btn--primary"
                            disabled={updatingId === request._id}
                            onClick={() => handleEquipmentRequestAction(request._id, "accept")}
                            style={{ marginRight: "0.5rem" }}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="btn"
                            disabled={updatingId === request._id}
                            onClick={() => handleEquipmentRequestAction(request._id, "reject")}
                            style={{ background: "#fee2e2", color: "#b91c1c" }}
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="badge badge--success">{request.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showDelayModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: "white",
            padding: "2rem",
            borderRadius: "8px",
            maxWidth: "500px",
            width: "90%",
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
          }}>
            <h2 style={{ marginTop: 0 }}>Mark Complaint as Completed</h2>
            <p style={{ marginBottom: "1rem", color: "#666" }}>
              Upload photos of the repaired equipment and provide a delay reason if applicable.
            </p>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>
                Repaired Photos (Required, max 5 images, 10MB each)
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setRepairedPhotos(Array.from(e.target.files))}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ddd"
                }}
              />
              {repairedPhotos.length > 0 && (
                <p style={{ fontSize: "0.85rem", color: "#666", marginTop: "0.5rem" }}>
                  {repairedPhotos.length} file(s) selected
                </p>
              )}
            </div>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>
                Reason for Delay {isDelayRequired() ? "(Required)" : "(Optional)"}
              </label>
              <p style={{ marginBottom: "0.5rem", color: "#666", fontSize: "0.9rem" }}>
                {isDelayRequired() ? "This is required because the complaint is older than one day." : "This is optional if the complaint is less than one day old."}
              </p>
              <textarea
                value={delayReason}
                onChange={handleDelayReasonChange}
                placeholder="Enter reason for delay..."
                style={{
                  width: "100%",
                  height: "120px",
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ddd",
                  fontFamily: "inherit",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
              />
              <p style={{ fontSize: "0.85rem", color: wordCount > 100 ? "#dc2626" : "#666", marginTop: "0.5rem" }}>
                Word count: {wordCount}/100
              </p>
            </div>
            <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={submitResolve}
                disabled={wordCount > 100 || (selectedComplaint && isDelayRequired() && !delayReason.trim()) || repairedPhotos.length === 0}
                style={{ flex: 1 }}
              >
                Mark Completed
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setShowDelayModal(false);
                  setDelayReason("");
                  setRepairedPhotos([]);
                }}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MaintenancePage;
