const Permission = require("../models/Permission");

const PERMISSIONS = {
  resources: [
    "users",
    "rooms",
    "bookings",
    "timeslots",
    "maintenance",
    "complaints",
    "notifications",
    "equipmentRequests"
  ],

  default: {
    ADMIN: {
      users: "WRITE",
      rooms: "WRITE",
      bookings: "WRITE",
      timeslots: "WRITE",
      maintenance: "WRITE",
      complaints: "WRITE",
      notifications: "WRITE",
      equipmentRequests: "WRITE"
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
      bookings: "READ",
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
  }
};

function levelValue(accessValue) {
  const map = { NONE: 0, READ: 1, WRITE: 2 };
  return map[accessValue] || 0;
}

async function seedDefaultPermissions() {
  for (const role of Object.keys(PERMISSIONS.default)) {
    for (const resource of PERMISSIONS.resources) {
      const access = PERMISSIONS.default[role][resource] || "NONE";
      await Permission.findOneAndUpdate(
        { role, resource },
        { role, resource, access },
        { upsert: true, new: true }
      );
    }
  }
}

async function getPermission(role, resource) {
  if (!role || !resource) return "NONE";
  const perm = await Permission.findOne({ role, resource });
  return perm ? perm.access : "NONE";
}

async function checkPermission(role, resource, required) {
  const actual = await getPermission(role, resource);
  return levelValue(actual) >= levelValue(required);
}

module.exports = {
  PERMISSIONS,
  levelValue,
  seedDefaultPermissions,
  getPermission,
  checkPermission
};
