export const rolePermissions = {
  ADMIN: {
    users: "WRITE",
    rooms: "WRITE",
    bookings: "WRITE",
    timeslots: "WRITE",
    maintenance: "WRITE",
    complaints: "WRITE",
    notifications: "WRITE"
  },
  FACULTY: {
    users: "READ",
    rooms: "READ",
    bookings: "WRITE",
    timeslots: "READ",
    maintenance: "WRITE",
    complaints: "WRITE",
    notifications: "READ",
    equipmentRequests: "WRITE"
  },
  STUDENT: {
    users: "NONE",
    rooms: "READ",
    bookings: "WRITE",
    timeslots: "READ",
    maintenance: "READ",
    complaints: "WRITE",
    notifications: "READ",
    equipmentRequests: "NONE"
  },
  MAINTENANCE: {
    users: "NONE",
    rooms: "READ",
    bookings: "READ",
    timeslots: "READ",
    maintenance: "READ",
    complaints: "WRITE",
    notifications: "READ",
    equipmentRequests: "WRITE"
  }
};

const level = { NONE: 0, READ: 1, WRITE: 2 };

export function can(role, resource, action) {
  if (!role || !resource || !action) return false;
  const permission = rolePermissions[role]?.[resource] || "NONE";
  return level[permission] >= level[action];
}
