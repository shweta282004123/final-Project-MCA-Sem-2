import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentRegister.css";

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-={}[\];':"\\|,.<>/?]/;

function StudentRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    sname: "", email: "", password: "", confirmPassword: "",
    phone: "", branch: "", address: ""
  });
  const [errors, setErrors]         = useState({});
  const [touched, setTouched]       = useState({});
  const [generalError, setGeneralError] = useState("");
  const [successMsg, setSuccessMsg]     = useState("");
  const [loading, setLoading]           = useState(false);
  const [alreadyReg, setAlreadyReg]     = useState(false);
  const [showPw, setShowPw]             = useState(false);
  const [showCpw, setShowCpw]           = useState(false);
  const [pwFocused, setPwFocused]       = useState(false);

  const validateField = (name, value) => {
    switch (name) {
      case "sname":           return !value.trim() ? "Name required" : value.length < 3 ? "Min 3 chars" : "";
      case "email":           case "email":
  return !value.trim()
    ? "Email required"
    : !value.endsWith("@asmedu.org")
    ? "Only college email allowed"
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    ? "Invalid email"
    : "";
      case "password": {
        if (!value) return "Password required";
        if (value.length < 8) return "Min 8 characters required";
        if (!/[A-Z]/.test(value)) return "Must include at least one uppercase letter (A-Z)";
        if (!/[a-z]/.test(value)) return "Must include at least one lowercase letter (a-z)";
        if (!SPECIAL_CHAR_REGEX.test(value)) return "Must include at least one special character (!@#$...)";
        return "";
      }
      case "confirmPassword": return value !== formData.password ? "Passwords do not match" : "";
      case "phone":           return !/^[6-9][0-9]{9}$/.test(value) ? "Enter valid 10 digit number" : "";
      case "branch":          return !value ? "Select branch" : "";
      case "address":         return !value.trim() ? "Address required" : "";
      default: return "";
    }
  };

  const handleChange = e => {
    let { name, value } = e.target;
    if (name === "phone") value = value.replace(/\D/g, "").slice(0, 10);
    setFormData(prev => ({ ...prev, [name]: value }));
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    setGeneralError(""); setSuccessMsg(""); setAlreadyReg(false);
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const newErrors = {};
    Object.keys(formData).forEach(k => newErrors[k] = validateField(k, formData[k]));
    setErrors(newErrors);
    setTouched({ sname: true, email: true, password: true, confirmPassword: true, phone: true, branch: true, address: true });
    if (Object.values(newErrors).some(e => e !== "")) return;

    setLoading(true); setGeneralError(""); setSuccessMsg(""); setAlreadyReg(false);
    try {
      const { confirmPassword, ...data } = formData;
      const res    = await fetch("http://localhost:7000/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (res.status === 409) return setAlreadyReg(true);
      if (res.ok) {
        setSuccessMsg("Registration successful! Redirecting to login...");
        setFormData({ sname: "", email: "", password: "", confirmPassword: "", phone: "", branch: "", address: "" });
        setTouched({}); setErrors({});
        setTimeout(() => navigate("/login"), 1500);
        return;
      }
      setGeneralError(result.message || "Something went wrong");
    } catch {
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
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h2>Student Registration</h2>
          <p>Create your JobBridge account</p>
        </div>

        <form onSubmit={handleSubmit} noValidate autoComplete="off">
          <div className="sr-grid">

            <div className="sr-fg sr-full">
              <label className="sr-label">Full Name</label>
              <input className={`sr-input ${touched.sname && errors.sname ? "err" : ""}`}
                name="sname" placeholder="Enter your full name"
                value={formData.sname} onChange={handleChange} />
              {touched.sname && errors.sname && <span className="sr-err">{errors.sname}</span>}
            </div>

            <div className="sr-fg sr-full">
              <label className="sr-label">Email</label>
              <input className={`sr-input ${touched.email && errors.email ? "err" : ""}`}
                name="email" placeholder="you@example.com"
                value={formData.email} onChange={handleChange} />
              {touched.email && errors.email && <span className="sr-err">{errors.email}</span>}
            </div>

            {/* Password field with popup checklist */}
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

              {/* Popup checklist — shows on focus */}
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

            <div className="sr-fg">
              <label className="sr-label">Confirm Password</label>
              <div className="sr-pw-wrap">
                <input className={`sr-input ${touched.confirmPassword && errors.confirmPassword ? "err" : ""}`}
                  type={showCpw ? "text" : "password"} name="confirmPassword"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword} onChange={handleChange} />
                <button type="button" className="sr-pw-eye" onClick={() => setShowCpw(p => !p)}>
                  {showCpw ? "🙈" : "👁"}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && <span className="sr-err">{errors.confirmPassword}</span>}
            </div>

            <div className="sr-fg">
              <label className="sr-label">Phone</label>
              <input className={`sr-input ${touched.phone && errors.phone ? "err" : ""}`}
                name="phone" placeholder="10-digit mobile number"
                value={formData.phone} onChange={handleChange} />
              {touched.phone && errors.phone && <span className="sr-err">{errors.phone}</span>}
            </div>

            <div className="sr-fg">
              <label className="sr-label">Branch</label>
              <select className={`sr-select ${touched.branch && errors.branch ? "err" : ""}`}
                name="branch" value={formData.branch} onChange={handleChange}>
                <option value="">Select Branch</option>
                <option>Computer</option>
                <option>IT</option>
                <option>Mechanical</option>
                <option>Civil</option>
                <option>Electrical</option>
              </select>
              {touched.branch && errors.branch && <span className="sr-err">{errors.branch}</span>}
            </div>

            <div className="sr-fg sr-full">
              <label className="sr-label">Address</label>
              <textarea className={`sr-textarea ${touched.address && errors.address ? "err" : ""}`}
                name="address" placeholder="Enter your full address" rows={3}
                value={formData.address} onChange={handleChange} />
              {touched.address && errors.address && <span className="sr-err">{errors.address}</span>}
            </div>

          </div>

          {generalError && <div className="sr-alert sr-alert-error" style={{marginTop:"12px"}}>{generalError}</div>}
          {successMsg   && <div className="sr-alert sr-alert-success" style={{marginTop:"12px"}}>{successMsg}</div>}
          {alreadyReg   && <div className="sr-alert sr-alert-warn" style={{marginTop:"12px"}}>Already registered! Please login.</div>}

          <div className="sr-actions">
            <button type="submit" className="sr-btn-primary" disabled={loading}>
              {loading ? "Registering..." : "Register"}
            </button>
            <p className="sr-login-link">
              Already have an account? <span onClick={() => navigate("/login")}>Login here</span>
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}

export default StudentRegister;
