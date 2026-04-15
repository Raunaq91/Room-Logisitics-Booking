import React from "react";

function classForStatus(status) {
  const s = String(status || "")
    .toUpperCase()
    .replace(/\s+/g, "_");

  if (["APPROVED", "AVAILABLE", "RESOLVED"].includes(s)) return "badge badge--success";
  if (["PENDING", "IN_PROGRESS", "BOOKED"].includes(s)) return "badge badge--warning";
  if (["REJECTED", "UNDER_MAINTENANCE"].includes(s)) return "badge badge--danger";
  if (["OPEN"].includes(s)) return "badge badge--info";
  return "badge badge--neutral";
}

export default function StatusBadge({ status, children }) {
  const text = children ?? status;
  return <span className={classForStatus(status)}>{text}</span>;
}
