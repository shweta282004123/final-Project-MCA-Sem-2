import React from "react";
import { useNavigate } from "react-router-dom";
import "./WelcomePage.css";

function WelcomePage() {
  const navigate = useNavigate();

  return (
    <div className="wb">
      <div className="wb-orb wb-o1"></div>
      <div className="wb-orb wb-o2"></div>
      <div className="wb-orb wb-o3"></div>

      <div className="wb-wrap">

        <div className="wb-badge">
          <div className="wb-dot"></div>
          Portal Live — Placements 2025
        </div>

        <div className="wb-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </div>

        <h1 className="wb-title">JobBridge <span>Portal</span></h1>
        <p className="wb-sub">College Placement Management System — Connect. Apply. Succeed.</p>

        <div className="wb-grid">

          <div className="wc wc-s">
            <div className="wc-icon-wrap">🎓</div>
            <h3>Student</h3>
            <p>Register & apply for campus placements at top companies</p>
            <div className="wc-btns">
              <button className="wb-btn wb-btn-p" onClick={() => navigate("/register")}>Register</button>
              <button className="wb-btn wb-btn-o" onClick={() => navigate("/login")}>Login</button>
            </div>
          </div>

          <div className="wc wc-c">
            <div className="wc-icon-wrap">🏢</div>
            <h3>Company</h3>
            <p>Post job openings & discover the best campus talent</p>
            <div className="wc-btns">
              <button className="wb-btn wb-btn-p" onClick={() => navigate("/company/register")}>Register</button>
              <button className="wb-btn wb-btn-o" onClick={() => navigate("/company/login")}>Login</button>
            </div>
          </div>

          <div className="wc wc-a">
            <div className="wc-icon-wrap">🛡️</div>
            <h3>Admin</h3>
            <p>Manage students, companies & all placement activities</p>
            <div className="wc-btns">
              <button className="wb-btn wb-btn-p" onClick={() => navigate("/admin/login")}>Login</button>
            </div>
          </div>

        </div>

        {/* <p className="wb-footer">© 2025 JobBridge — All rights reserved</p> */}

      </div>
    </div>
  );
}

export default WelcomePage;