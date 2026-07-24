import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, endpoints } from "../services/apiClient";

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await api.post(endpoints.login, { email, password, role });
      const user = res.data.user;
      window.localStorage.setItem("currentUser", JSON.stringify(user));
      navigate("/dashboard");
    } catch (err) {
      const message =
        err.response?.data?.error || err.message || "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-layout">
      <div className="login-hero">
        <span className="login-hero__badge">College portal</span>
        <h1 className="login-hero__title">
          Room booking & logistics, simplified.
        </h1>
        <p className="login-hero__text">
          Reserve classrooms and labs, track bookings, and coordinate
          maintenance from one place. Built for faculty, staff, and students.
        </p>
      </div>
      <div className="login-panel">
        <div className="login-card">
          <h2 className="login-card__title">Welcome back</h2>
          <p className="login-card__lead">
            Sign in with your college email to continue.
          </p>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field__label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="field__input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="field__input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="role">
                Role
              </label>
              <select
                id="role"
                className="field__input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="" disabled>
                  Select role
                </option>
                <option value="ADMIN">Admin</option>
                <option value="FACULTY">Faculty</option>
                <option value="STUDENT">Student</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
            </div>
            {error && (
              <div className="alert alert--error" role="alert">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="btn btn--primary"
              disabled={loading}
              style={{ width: "100%", marginTop: "0.25rem" }}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
