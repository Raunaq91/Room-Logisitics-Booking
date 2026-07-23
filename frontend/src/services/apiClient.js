import axios from "axios";

// Adjust baseURL to match your backend server (port/path)
export const api = axios.create({
  baseURL: "http://localhost:3001/api"
});

api.interceptors.request.use((config) => {
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  if (currentUser?.email) {
    config.headers = config.headers || {};
    config.headers["x-user-email"] = currentUser.email;
    config.headers["x-user-id"] = currentUser.id || currentUser._id;
  }
  return config;
});

export const endpoints = {
  login: "/auth/login",
  rooms: "/rooms",
  bookings: "/bookings",
  approveBooking: (id) => `/bookings/approve/${id}`,
  declineBooking: (id) => `/bookings/decline/${id}`,
  complaints: "/complaints",
  complaintStatus: (id) => `/complaints/${id}/status`,
  equipmentFailureComplaint: "/complaints/equipment-failure",
  maintenance: "/maintenance",
  equipmentRequests: "/equipment-requests",
  equipmentRequestsCreate: "/equipment-requests/create",
  equipmentRequestsAccept: (id) => `/equipment-requests/accept/${id}`,
  equipmentRequestsReject: (id) => `/equipment-requests/reject/${id}`,
  notifications: "/notifications",
  timeslots: "/timeslots",
  timetables: "/timetables",
  users: "/users",
  migrateRooms: "/rooms/migrate/fix-maintenance"
};

