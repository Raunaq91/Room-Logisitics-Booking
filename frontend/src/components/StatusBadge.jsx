import React from "react";

function classForStatus(status) {
  const s = String(status || "")
    .toUpperCase()
    .replace(/\s+/g, "_");

  // Treat UNDER_MAINTENANCE as AVAILABLE for display
  const displayStatus = s === "UNDER_MAINTENANCE" ? "AVAILABLE" : s;

  if (["APPROVED", "AVAILABLE", "RESOLVED"].includes(displayStatus)) return "badge badge--success";
  if (["PENDING", "IN_PROGRESS", "BOOKED"].includes(displayStatus)) return "badge badge--warning";
  if (["REJECTED"].includes(displayStatus)) return "badge badge--danger";
  if (["OPEN"].includes(displayStatus)) return "badge badge--info";
  return "badge badge--neutral";
}

export default function StatusBadge({ status, children }) {
  const text = children ?? status;
  return <span className={classForStatus(status)}>{text}</span>;
}
