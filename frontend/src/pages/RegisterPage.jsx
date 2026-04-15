import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, endpoints } from "../services/apiClient";

function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "STUDENT"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await api.post("/users/register", formData);
      navigate("/login");
    } catch (err) {
      const message =
        err.response?.data?.error || err.message || "Registration failed";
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
          Join the campus community
        </h1>
        <p className="login-hero__text">
          Create your account to access room bookings and logistics management.
        </p>
      </div>
      <div className="login-panel">
        <div className="login-card">
          <h2 className="login-card__title">Create account</h2>
          <p className="login-card__lead">
            Fill in your details to get started.
          </p>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field__label" htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                name="fullName"
                className="field__input"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                className="field__input"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                className="field__input"
                type="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                required
              />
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
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>
          <p style={{ textAlign: "center", marginTop: "1rem" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--primary)" }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;