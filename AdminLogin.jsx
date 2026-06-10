import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentRegister.css";

const ADMIN_EMAIL    = "admin@gmail.com";
const ADMIN_PASSWORD = "admin123";

function AdminLogin() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors]     = useState({});
  const [touched, setTouched]   = useState({});
  const [apiMsg, setApiMsg]     = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);

  const validateField = (name, value) => {
    if (name === "email") {
      if (!value) return "Email is required";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Invalid email";
    }
    if (name === "password") {
      if (!value) return "Password required";
      if (value.length < 6) return "Minimum 6 characters";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setTouched({ ...touched, [name]: true });
    setErrors({ ...errors, [name]: validateField(name, value) });
    setApiMsg(""); setSuccessMsg("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    Object.keys(formData).forEach(k => { newErrors[k] = validateField(k, formData[k]); });
    setErrors(newErrors);
    setTouched({ email: true, password: true });
    if (Object.values(newErrors).some(e => e !== "")) return;

    setLoading(true);
    setTimeout(() => {
      if (formData.email === ADMIN_EMAIL && formData.password === ADMIN_PASSWORD) {
        localStorage.setItem("admin", "true");
        setSuccessMsg("Admin Login Successful! Redirecting...");
        setTimeout(() => navigate("/admin/dashboard"), 1000);
      } else {
        setApiMsg("Invalid Email or Password");
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="sr">
      <div className="sr-orb sr-o1"></div>
      <div className="sr-orb sr-o2"></div>

      <div className="sr-card" style={{ maxWidth: "400px" }}>

        <div className="sr-head">
          <div className="sr-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4"/>
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
              <path d="M18 3l2 2-5 5-2-2"/>
            </svg>
          </div>
          <h2>Admin Login</h2>
          <p>Sign in to your admin panel</p>
        </div>

        <form onSubmit={handleSubmit} noValidate autoComplete="off">
          <div className="sr-grid">

            <div className="sr-fg sr-full">
              <label className="sr-label">Email</label>
              <input
                className={`sr-input ${touched.email && errors.email ? "err" : ""}`}
                type="email" name="email"
                placeholder="admin@gmail.com"
                value={formData.email}
                onChange={handleChange}
              />
              {touched.email && errors.email && <span className="sr-err">{errors.email}</span>}
            </div>

            <div className="sr-fg sr-full">
              <label className="sr-label">Password</label>
              <div className="sr-pw-wrap">
                <input
                  className={`sr-input ${touched.password && errors.password ? "err" : ""}`}
                  type={showPw ? "text" : "password"}
                  name="password"
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button type="button" className="sr-pw-eye" onClick={() => setShowPw(p => !p)}>
                  {showPw ? "🙈" : "👁"}
                </button>
              </div>
              {touched.password && errors.password && <span className="sr-err">{errors.password}</span>}
            </div>

          </div>

          {apiMsg     && <div className="sr-alert sr-alert-error"   style={{ marginTop: "12px" }}>{apiMsg}</div>}
          {successMsg && <div className="sr-alert sr-alert-success" style={{ marginTop: "12px" }}>{successMsg}</div>}

          <div className="sr-actions">
            <button type="submit" className="sr-btn-primary" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

export default AdminLogin;
