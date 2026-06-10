import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentRegister.css";

function CompanyLogin() {
  const navigate = useNavigate();

  const [loginData,  setLoginData]  = useState({ email: "", password: "" });
  const [errors,     setErrors]     = useState({});
  const [touched,    setTouched]    = useState({});
  const [loading,    setLoading]    = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [apiMsg,     setApiMsg]     = useState("");
  const [showPw,     setShowPw]     = useState(false);

  const validateField = (name, value) => {
    if (name === "email") {
      if (!value) return "Email required";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Invalid email";
    }
    if (name === "password") {
      if (!value)           return "Password required";
      if (value.length < 6) return "Min 6 characters";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setLoginData({ ...loginData, [name]: value });
    setTouched({  ...touched,   [name]: true  });
    setErrors({   ...errors,    [name]: validateField(name, value) });
    setSuccessMsg(""); setApiMsg("");
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(loginData).forEach((k) => { newErrors[k] = validateField(k, loginData[k]); });
    setErrors(newErrors);
    return Object.values(newErrors).every((e) => e === "");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!validateForm()) return;

    setLoading(true); setApiMsg("");
    try {
      const res  = await fetch("http://localhost:7000/company/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginData),
      });
      const data = await res.json();

      if (res.status === 200) {
        localStorage.setItem("company", JSON.stringify(data.company));
        setSuccessMsg("Login successful! Redirecting...");
        setTimeout(() => navigate("/company/dashboard"), 1500);
      } else if (res.status === 404) {
        setApiMsg("Company not found");
      } else if (res.status === 401) {
        setApiMsg("Wrong password");
      } else {
        setApiMsg("Login failed");
      }
    } catch (error) {
      console.error(error);
      setApiMsg("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sr">
      <div className="sr-orb sr-o1"></div>
      <div className="sr-orb sr-o2"></div>

      <div className="sr-card" style={{ maxWidth: "400px" }}>

        <div className="sr-head">
          <div className="sr-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18M3 7v14M21 7v14M6 21V11M9 21V11M12 21V11M15 21V11M18 21V11"/>
              <path d="M3 7l9-4 9 4"/>
            </svg>
          </div>
          <h2>Company Login</h2>
          <p>Welcome back to JobBridge</p>
        </div>

        <form onSubmit={handleLogin} noValidate autoComplete="off">
          <div className="sr-grid">

            <div className="sr-fg sr-full">
              <label className="sr-label">Company Email</label>
              <input
                className={`sr-input ${touched.email && errors.email ? "err" : ""}`}
                name="email" type="text"
                placeholder="company@example.com"
                value={loginData.email}
                onChange={handleChange}
              />
              {touched.email && errors.email && <span className="sr-err">{errors.email}</span>}
            </div>

            <div className="sr-fg sr-full">
              <label className="sr-label">Password</label>
              <div className="sr-pw-wrap">
                <input
                  className={`sr-input ${touched.password && errors.password ? "err" : ""}`}
                  name="password"
                  type={showPw ? "text" : "password"}
                  placeholder="Enter your password"
                  value={loginData.password}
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
            <p className="sr-login-link">
              New company? <span onClick={() => navigate("/company/register")}>Register here</span>
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}

export default CompanyLogin;
