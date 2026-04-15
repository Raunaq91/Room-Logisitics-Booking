import React from "react";
import { Routes, Route, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RoomsPage from "./pages/RoomsPage.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import ComplaintsPage from "./pages/ComplaintsPage.jsx";
import MaintenancePage from "./pages/MaintenancePage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import FurnitureRequestPage from "./pages/FurnitureRequestPage.jsx";
import { can } from "./utils/rolePermissions";

const navItems = [
  { to: "/dashboard", label: "Dashboard", resource: null },
  { to: "/rooms", label: "Rooms", resource: "rooms" },
  { to: "/bookings", label: "Bookings", resource: "bookings" },
  { to: "/calendar", label: "Calendar", resource: "timeslots" },
  { to: "/complaints", label: "Complaints", resource: "complaints" },
  { to: "/furniture-requests", label: "Resource Requests", resource: "equipmentRequests" },
  { to: "/maintenance", label: "Maintenance", resource: "maintenance" }
];

function AppShell() {
  const navigate = useNavigate();
  const currentUser = JSON.parse(window.localStorage.getItem("currentUser") || "null");
  const role = currentUser?.role;

  const handleLogout = () => {
    window.localStorage.removeItem("currentUser");
    navigate("/login", { replace: true });
  };

  const visibleNavItems = navItems.filter((item) => {
    if (!item.resource) return true;
    if (item.resource === "equipmentRequests") {
      return role === "ADMIN" || role === "FACULTY";
    }
    return can(role, item.resource, "READ");
  });

  return (
    <>
      <header className="topbar">
        <NavLink to="/dashboard" className="topbar__brand">
          <span className="topbar__logo">CR</span>
          <div>
            <p className="topbar__title">Campus Rooms & Logistics</p>
            <p className="topbar__subtitle">Booking & operations</p>
          </div>
        </NavLink>
        <div className="topbar__right">
          <nav className="topbar__nav" aria-label="Main">
            {visibleNavItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link--active" : "nav-link"
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <button className="topbar__logout btn btn--primary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/complaints" element={<ComplaintsPage />} />
        <Route path="/furniture-requests" element={<FurnitureRequestPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
      </Route>
    </Routes>
  );
}

function App() {
  const location = useLocation();
  const isLogin = location.pathname === "/login";

  return (
    <div className={isLogin ? "app app--login" : "app"}>
      <AppRoutes />
    </div>
  );
}

export default App;
