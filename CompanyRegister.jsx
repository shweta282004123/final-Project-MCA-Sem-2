import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentRegister.css";

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-={}[\];':"\\|,.<>/?]/;

const INDUSTRIES = [
  "Information Technology", "Finance & Banking", "Healthcare",
  "Manufacturing", "Retail & E-Commerce", "Education",
  "Construction", "Logistics & Transport", "Media & Entertainment", "Other"
];

function CompanyRegister() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    cname: "", nrname: "", email: "",
    industry: "", password: "", confirmPassword: "",
  });

  const [errors, setErrors]                 = useState({});
  const [touched, setTouched]               = useState({});
  const [generalError, setGeneralError]     = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading]               = useState(false);
  const [showPw, setShowPw]                 = useState(false);
  const [showCpw, setShowCpw]               = useState(false);
  const [pwFocused, setPwFocused]           = useState(false);
  const [ddOpen, setDdOpen]                 = useState(false);

  const validateField = (name, value, form = formData) => {
    switch (name) {
      case "cname":    return value.trim().length >= 2 ? "" : "Company name required (min 2 chars)";
      case "nrname":   return value.trim().length >= 2 ? "" : "HR name required (min 2 chars)";
      case "email":    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Invalid email";
      case "industry": return value ? "" : "Select an industry";
      case "password": {
        if (!value) return "Password required";
        if (value.length < 8) return "Min 8 characters required";
        if (!/[A-Z]/.test(value)) return "Must include at least one uppercase letter (A-Z)";
        if (!/[a-z]/.test(value)) return "Must include at least one lowercase letter (a-z)";
        if (!SPECIAL_CHAR_REGEX.test(value)) return "Must include at least one special character (!@#$...)";
        return "";
      }
      case "confirmPassword": return value === form.password ? "" : "Passwords do not match";
      default: return "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...formData, [name]: value };
    setFormData(updatedForm);
    setTouched({ ...touched, [name]: true });
    const updatedErrors = { ...errors, [name]: validateField(name, value, updatedForm) };
    if (name === "password") {
      updatedErrors.confirmPassword = validateField("confirmPassword", updatedForm.confirmPassword, updatedForm);
    }
    setErrors(updatedErrors);
    setGeneralError("");
    setSuccessMessage("");
  };

  const handleIndustrySelect = (value) => {
    const updatedForm = { ...formData, industry: value };
    setFormData(updatedForm);
    setTouched({ ...touched, industry: true });
    setErrors({ ...errors, industry: validateField("industry", value, updatedForm) });
    setDdOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const allTouched = Object.keys(formData).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);
    const newErrors = {};
    Object.keys(formData).forEach(k => { newErrors[k] = validateField(k, formData[k]); });
    setErrors(newErrors);
    if (Object.values(newErrors).some(e => e)) return;

    setLoading(true);
    try {
      const { confirmPassword, ...data } = formData;
      const res = await fetch("http://localhost:7000/company/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (res.status === 409) { setGeneralError("Email already registered! Please login."); return; }
      if (res.ok) {
        setGeneralError("");
        setSuccessMessage("Company registered successfully!");
        setTimeout(() => navigate("/company/login"), 2000);
        return;
      }
      setGeneralError(result.message || "Something went wrong");
    } catch (err) {
      console.error(err);
      setGeneralError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const pwRules = [
    { rule: formData.password.length >= 8,              text: "At least 8 characters" },
    { rule: /[A-Z]/.test(formData.password),            text: "At least one uppercase letter (A-Z)" },
    { rule: /[a-z]/.test(formData.password),            text: "At least one lowercase letter (a-z)" },
    { rule: SPECIAL_CHAR_REGEX.test(formData.password), text: "At least one special character (!@#$...)" },
  ];

  return (
    <div className="sr">
      <div className="sr-orb sr-o1"></div>
      <div className="sr-orb sr-o2"></div>

      <div className="sr-card">

        <div className="sr-head">
          <div className="sr-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18M3 7v14M21 7v14M6 21V11M9 21V11M12 21V11M15 21V11M18 21V11"/>
              <path d="M3 7l9-4 9 4"/>
            </svg>
          </div>
          <h2>Company Registration</h2>
          <p>Create your JobBridge company account</p>
        </div>

        <form onSubmit={handleSubmit} noValidate autoComplete="off">
          <div className="sr-grid">

            {/* Company Name */}
            <div className="sr-fg sr-full">
              <label className="sr-label">Company Name</label>
              <input
                className={`sr-input ${touched.cname && errors.cname ? "err" : ""}`}
                name="cname" placeholder="Enter company name"
                value={formData.cname} onChange={handleChange}
              />
              {touched.cname && errors.cname && <span className="sr-err">{errors.cname}</span>}
            </div>

            {/* HR Name */}
            <div className="sr-fg sr-full">
              <label className="sr-label">HR Name</label>
              <input
                className={`sr-input ${touched.nrname && errors.nrname ? "err" : ""}`}
                name="nrname" placeholder="HR Name"
                value={formData.nrname} onChange={handleChange}
              />
              {touched.nrname && errors.nrname && <span className="sr-err">{errors.nrname}</span>}
            </div>

            {/* Email */}
            <div className="sr-fg sr-full">
              <label className="sr-label">Company Email</label>
              <input
                className={`sr-input ${touched.email && errors.email ? "err" : ""}`}
                name="email" placeholder="company@example.com"
                value={formData.email} onChange={handleChange}
              />
              {touched.email && errors.email && <span className="sr-err">{errors.email}</span>}
            </div>

            {/* Industry — custom dropdown opening UPWARD */}
            <div
              className="sr-fg sr-full"
              style={{ position: "relative" }}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDdOpen(false); }}
            >
              <label className="sr-label">Industry</label>
              <div
                tabIndex={0}
                onClick={() => setDdOpen(p => !p)}
                onKeyDown={(e) => e.key === "Enter" && setDdOpen(p => !p)}
                className={`sr-input ${touched.industry && errors.industry ? "err" : ""}`}
                style={{
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  userSelect: "none",
                  color: formData.industry ? "#e8eaf0" : "#4b5563",
                }}
              >
                {formData.industry || "Select Industry"}
                <span style={{ fontSize: "11px", color: "#6b7280" }}>{ddOpen ? "▲" : "▼"}</span>
              </div>

              {ddOpen && (
                <ul style={{
                  position: "absolute",
                  bottom: "calc(100% + 4px)",
                  left: 0, right: 0,
                  zIndex: 200,
                  background: "#1a1e28",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "8px",
                  boxShadow: "0 -6px 20px rgba(0,0,0,0.4)",
                  listStyle: "none",
                  margin: 0, padding: "4px 0",
                  maxHeight: "220px",
                  overflowY: "auto",
                }}>
                  {INDUSTRIES.map(ind => (
                    <li
                      key={ind}
                      tabIndex={0}
                      onMouseDown={() => handleIndustrySelect(ind)}
                      onKeyDown={(e) => e.key === "Enter" && handleIndustrySelect(ind)}
                      style={{
                        padding: "9px 14px",
                        cursor: "pointer",
                        fontSize: "13px",
                        color: formData.industry === ind ? "#a78bfa" : "#e8eaf0",
                        background: formData.industry === ind ? "rgba(167,139,250,0.1)" : "transparent",
                        fontWeight: formData.industry === ind ? 600 : 400,
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
                      onMouseLeave={e => e.currentTarget.style.background = formData.industry === ind ? "rgba(167,139,250,0.1)" : "transparent"}
                    >
                      {ind}
                    </li>
                  ))}
                </ul>
              )}
              {touched.industry && errors.industry && <span className="sr-err">{errors.industry}</span>}
            </div>

            {/* Password */}
            <div className="sr-fg" style={{ position: "relative" }}>
              <label className="sr-label">Password</label>
              <div className="sr-pw-wrap">
                <input
                  className={`sr-input ${touched.password && errors.password ? "err" : ""}`}
                  type={showPw ? "text" : "password"}
                  name="password"
                  placeholder="Min 8 chars, A-Z, a-z, @#$..."
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={() => setPwFocused(true)}
                  onBlur={() => setPwFocused(false)}
                />
                <button type="button" className="sr-pw-eye" onClick={() => setShowPw(p => !p)}>
                  {showPw ? "🙈" : "👁"}
                </button>
              </div>

              {/* Popup checklist */}
              {pwFocused && (
                <div style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: 0,
                  zIndex: 100,
                  background: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "10px",
                  padding: "10px 14px",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                  minWidth: "240px",
                }}>
                  <p style={{ margin: "0 0 6px", fontSize: "11px", color: "#94a3b8", fontWeight: 600, letterSpacing: "0.04em" }}>
                    PASSWORD REQUIREMENTS
                  </p>
                  <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: "12px", lineHeight: "2" }}>
                    {pwRules.map(({ rule, text }) => (
                      <li key={text} style={{ color: rule ? "#22c55e" : "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "13px" }}>{rule ? "✔" : "✘"}</span>
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {touched.password && errors.password && <span className="sr-err">{errors.password}</span>}
            </div>

            {/* Confirm Password */}
            <div className="sr-fg">
              <label className="sr-label">Confirm Password</label>
              <div className="sr-pw-wrap">
                <input
                  className={`sr-input ${touched.confirmPassword && errors.confirmPassword ? "err" : ""}`}
                  type={showCpw ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
                <button type="button" className="sr-pw-eye" onClick={() => setShowCpw(p => !p)}>
                  {showCpw ? "🙈" : "👁"}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && <span className="sr-err">{errors.confirmPassword}</span>}
            </div>

          </div>

          {generalError   && <div className="sr-alert sr-alert-error"  style={{ marginTop: "12px" }}>{generalError}</div>}
          {successMessage && <div className="sr-alert sr-alert-success" style={{ marginTop: "12px" }}>{successMessage}</div>}

          <div className="sr-actions">
            <button type="submit" className="sr-btn-primary" disabled={loading}>
              {loading ? "Registering..." : "Register"}
            </button>
            <p className="sr-login-link">
              Already have an account? <span onClick={() => navigate("/company/login")}>Login here</span>
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}

export default CompanyRegister;
