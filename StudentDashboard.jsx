import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";
import ApplicationForm from "./ApplicationForm";

const BASE_URL = "http://localhost:7000";

function StudentDashboard() {
  const navigate  = useNavigate();
  const student   = JSON.parse(localStorage.getItem("student") || "{}");
  const studentId = student?.id;

  const [activeTab,    setActiveTab]    = useState("profile");
  const [profile,      setProfile]      = useState(null);
  const [jobs,         setJobs]         = useState([]);
  const [applications, setApplications] = useState([]);
  const [shortlisted,  setShortlisted]  = useState([]);
  const [interviews,   setInterviews]   = useState([]);
  const [selections,   setSelections]   = useState([]);
  const [savedJobs,    setSavedJobs]    = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [editMode,     setEditMode]     = useState(false);
  const [editData,     setEditData]     = useState({});
  const [search,       setSearch]       = useState("");
  const [toast,        setToast]        = useState({ text: "", type: "" });

  // ApplicationForm state — replaces old modal
  const [applyJob, setApplyJob] = useState(null); // job object or null

  useEffect(() => {
    if (!studentId) { navigate("/login"); return; }
    const saved = JSON.parse(localStorage.getItem(`savedJobs_${studentId}`) || "[]");
    setSavedJobs(saved);
    fetchAll();
  }, []); // eslint-disable-line

  const fetchAll = async () => {
    setLoading(true);

    const safeFetch = async (url, defaultValue) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(url);
        return await res.json();
      } catch (err) {
        console.error("API FAILED:", url);
        return defaultValue;
      }
    };

    try {
      const p   = await safeFetch(`${BASE_URL}/student/${studentId}`, {});
      const j   = await safeFetch(`${BASE_URL}/job`, []);
      const a   = await safeFetch(`${BASE_URL}/applications/${studentId}`, []);
      // const sh  = await safeFetch(`${BASE_URL}/shortlist/${studentId}`, []);
      const sh  = await safeFetch(`${BASE_URL}/shortlisted/student/${studentId}`, []);
      const iv  = await safeFetch(`${BASE_URL}/interviews/student/${studentId}`, []);
      const sel = await safeFetch(`${BASE_URL}/selections/student/${studentId}`, []);

      setProfile(p);
      setEditData(p);
      setJobs(j);
      setApplications(a);
      setShortlisted(sh);
      setInterviews(iv);
      setSelections(sel);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast({ text: "", type: "" }), 2500);
  };

  // ── PROFILE SAVE ─────────────────────────────────────────────
  const saveProfile = async () => {
    try {
      const res  = await fetch(`${BASE_URL}/student/update/${studentId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(editData);
        localStorage.setItem("student", JSON.stringify({ ...student, ...editData }));
        setEditMode(false); showToast("Profile updated ✅");
      } else showToast(data.message, "error");
    } catch { showToast("Server error ❌", "error"); }
  };

  // ── WITHDRAW ─────────────────────────────────────────────────
  const withdrawApp = async (appId) => {
    if (!window.confirm("Do you want to withdraw your application?")) return;
    try {
      await fetch(`${BASE_URL}/applications/withdraw/${appId}`, { method: "DELETE" });
      showToast("Withdrawn ✅"); fetchAll();
    } catch { showToast("Failed ❌", "error"); }
  };

  // ── SAVE JOB ─────────────────────────────────────────────────
  const toggleSaveJob = (job) => {
    const alreadySaved = savedJobs.some(j => j.job_id === job.job_id);
    const updated = alreadySaved
      ? savedJobs.filter(j => j.job_id !== job.job_id)
      : [...savedJobs, job];
    setSavedJobs(updated);
    localStorage.setItem(`savedJobs_${studentId}`, JSON.stringify(updated));
    showToast(alreadySaved ? "Job unsaved 🔖" : "Job saved ✅");
  };

  const appliedJobIds = applications.map(a => a.job_id);
  const filteredJobs  = jobs.filter(j =>
    j.title.toLowerCase().includes(search.toLowerCase()) ||
    j.company_name.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = (s) => {
    if (s === "Selected")            return "s-green";
    if (s === "Rejected")            return "s-red";
    if (s === "Interview Scheduled") return "s-purple";
    if (s === "Shortlisted")         return "s-amber";
    return "s-blue";
  };

  const tabs = [
    { key: "profile",     label: "👤 Profile"    },
    { key: "jobs",        label: "💼 All Jobs"    },
    { key: "applied",     label: "📋 Applied"     },
    { key: "saved",       label: "🔖 Saved"       },
    { key: "shortlisted", label: "⭐ Shortlisted" },
    { key: "interviews",  label: "📅 Interviews"  },
    { key: "selected",    label: "🏆 Selected"    },
    // { key: "stats",       label: "📊 Stats"       },
  ];

  if (loading) return (
    <div className="sd-loading"><div className="spinner" /><p>Loading...</p></div>
  );

  // ── If ApplicationForm is open, show it full-screen ──────────
  if (applyJob) {
    return (
      <ApplicationForm
        job={applyJob}
        studentId={studentId}
        student={profile}
        onBack={() => setApplyJob(null)}
        onSuccess={() => {
          setApplyJob(null);
          fetchAll();
          showToast("Application submitted 🎉");
        }}
        showToast={showToast}
      />
    );
  }

 const JobCard = ({ j }) => {
  const applied = appliedJobIds.includes(j.job_id);
  const expired = new Date(j.deadline) < new Date();
  const isSaved = savedJobs.some(s => s.job_id === j.job_id); // ← add this

  return (
    <div className="job-card">
      <div className="jc-top">
        <div>
          <h4>{j.title}</h4>
          <p className="jc-company">{j.company_name}</p>
        </div>
        {/* ← Add save button here */}
        <button
          className={`btn-save-job ${isSaved ? "saved" : ""}`}
          onClick={() => toggleSaveJob(j)}
          title={isSaved ? "Unsave" : "Save"}
        >
          {isSaved ? "Saved" : "Save"}
        </button>
      </div>
      <div className="jc-meta">
        <span>📍 {j.location}</span>
        <span>💰 {j.salary}</span>
        <span>📊 Min: {j.min_marks}%</span>
        <span>⏰ {new Date(j.deadline).toLocaleDateString("en-IN")}</span>
      </div>
      {expired ? (
        <button className="btn-expired" disabled>Deadline Passed</button>
      ) : applied ? (
        <button className="btn-applied" disabled>✅ Applied</button>
      ) : (
        <button className="btn-apply" onClick={() => setApplyJob(j)}>
          Apply Now →
        </button>
      )}
    </div>
  );
};
  return (
    <div className="sd-bg">
      <div className="orb orb1" /><div className="orb orb2" />

      {/* TOAST */}
      {toast.text && <div className={`sd-toast ${toast.type}`}>{toast.text}</div>}

      <div className="sd-wrapper">
        {/* HEADER */}
        <div className="sd-header">
          <div className="sd-header-left">
            <div className="avatar">{profile?.sname?.[0]?.toUpperCase() || "S"}</div>
            <div>
              <h1>Welcome, {profile?.sname?.split(" ")[0]} 👋</h1>
              <p>{profile?.email} &nbsp;|&nbsp; {profile?.branch}</p>
            </div>
          </div>
          <button className="logout-btn" onClick={() => { localStorage.removeItem("student"); navigate("/login"); }}>
            Logout
          </button>
        </div>

        {/* STATS BAR */}
        {/* <div className="sd-stats">
          {[
            { val: applications.length,                                          label: "Applied",     cls: "s-purple" },
            { val: applications.filter(a => a.status === "Shortlisted").length, label: "Shortlisted", cls: "s-amber"  },
            { val: interviews.length,                                            label: "Interviews",  cls: "s-blue"   },
            { val: selections.length,                                            label: "Selected",    cls: "s-green"  },
            { val: jobs.length,                                                  label: "Jobs",        cls: "s-teal"   },
          ].map((s, i) => (
            <div key={i} className={`sd-stat ${s.cls}`}>
              <span>{s.val}</span><p>{s.label}</p>
            </div>
          ))}
        </div> */}

        {/* TAB BAR */}
        <div className="tab-bar">
          {tabs.map(t => (
            <button key={t.key} className={`tab-btn ${activeTab === t.key ? "active" : ""}`}
              onClick={() => setActiveTab(t.key)}>{t.label}</button>
          ))}
        </div>

        {/* ── PROFILE ── */}
        {activeTab === "profile" && profile && (
          <div className="sd-card">
            <div className="card-header">
              <h3>👤 My Profile</h3>
              {!editMode
                ? <button className="btn-edit" onClick={() => setEditMode(true)}>✏️ Edit</button>
                : <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn-save" onClick={saveProfile}>💾 Save</button>
                    <button className="btn-cancel" onClick={() => { setEditMode(false); setEditData(profile); }}>Cancel</button>
                  </div>
              }
            </div>
            <div className="profile-grid">
              {[
                { label: "Full Name", key: "sname",  type: "text"               },
                { label: "Email",     key: "email",  type: "text", readOnly: true },
                { label: "Phone",     key: "phone",  type: "tel"                },
                { label: "Branch",    key: "branch", type: "text"               },
               
              ].map(f => (
                <div className="profile-field" key={f.key}>
                  <label>{f.label}</label>
                  {editMode && !f.readOnly
                    ? <input type={f.type} value={editData[f.key] || ""} onChange={e => setEditData({ ...editData, [f.key]: e.target.value })} />
                    : <p>{profile[f.key]}</p>}
                </div>
              ))}
              <div className="profile-field full-col">
                <label>Address</label>
                {editMode
                  ? <textarea rows={3} value={editData.address || ""} onChange={e => setEditData({ ...editData, address: e.target.value })} />
                  : <p>{profile.address}</p>}
              </div>
            </div>
          </div>
        )}

        {/* ── ALL JOBS ── */}
        {activeTab === "jobs" && (
          <div className="sd-card">
            <div className="card-header"><h3>💼 All Jobs ({filteredJobs.length})</h3></div>
            <div className="jf-bar">
              <input placeholder="🔍 Search job or company..." value={search}
                onChange={e => setSearch(e.target.value)} className="search-input" />
            </div>
            <div className="jobs-grid">
              {filteredJobs.length === 0
                ? <p className="empty">No jobs found</p>
                : filteredJobs.map(j => <JobCard key={j.job_id} j={j} />)}
            </div>
          </div>
        )}

        {/* ── APPLIED JOBS ── */}
        {activeTab === "applied" && (
          <div className="sd-card">
            <div className="card-header"><h3>📋 Applied Jobs ({applications.length})</h3></div>
            {applications.length === 0
              ? <div className="empty-state"><p>No applications yet</p><span>Go to the Jobs tab and apply!</span></div>
              : (
                <div className="tscroll">
                  <table>
                    <thead>
                      <tr><th>#</th><th>Job</th><th>Company</th><th>Status</th><th>Resume</th><th>Applied On</th></tr>
                    </thead>
                    <tbody>
                      {applications.map((a, i) => (
                        <tr key={a.id}>
                          <td>{i + 1}</td>
                          <td><strong>{a.title}</strong></td>
                          <td>{a.company_name}</td>
                          <td><span className={`status-badge ${statusColor(a.status)}`}>{a.status}</span></td>
                          <td>
                            {a.resume_path
                              ? <a href={`${BASE_URL}/${a.resume_path}`} target="_blank" rel="noreferrer" className="resume-link">📄 View</a>
                              : "—"}
                          </td>
                          <td>{new Date(a.applied_at).toLocaleDateString("en-IN")}</td>
                          <td>
                            {a.status === "Applied" &&
                              <button className="btn-del" onClick={() => withdrawApp(a.id)}>Withdraw</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
          </div>
        )}

        {/* ── SAVED JOBS ── */}
        {activeTab === "saved" && (
          <div className="sd-card">
            <div className="card-header"><h3>🔖 Saved Jobs ({savedJobs.length})</h3></div>
            {savedJobs.length === 0
              ? <div className="empty-state"><p>No saved jobs</p><span>Go to 'All Jobs' and save it!</span></div>
              : <div className="jobs-grid">{savedJobs.map(j => <JobCard key={j.job_id} j={j} />)}</div>
            }
          </div>
        )}

        {/* ── SHORTLISTED ── */}
        {activeTab === "shortlisted" && (
          <div className="sd-card">
            <div className="card-header"><h3>⭐ Shortlisted({shortlisted.length})</h3></div>
            {shortlisted.length === 0
              ? <div className="empty-state"><p>Not Shortlisted</p><span>apply for job ! </span></div>
              : (
                <div className="tscroll">
                  <table>
                    <thead>
                      <tr><th>#</th><th>Job</th><th>Company</th><th>Location</th><th>Salary</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {shortlisted.map((s, i) => (
                        <tr key={s.id || i}>
                          <td>{i + 1}</td>
                          <td><strong>{s.title || s.job_title}</strong></td>
                          <td>{s.company_name}</td>
                          <td>{s.location}</td>
                          <td>{s.salary}</td>
                          <td>{s.shortlisted_at ? new Date(s.shortlisted_at).toLocaleDateString("en-IN") : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
          </div>
        )}

        {/* ── INTERVIEWS ── */}
        {activeTab === "interviews" && (
          <div className="sd-card">
            <div className="card-header"><h3>📅 My Interviews ({interviews.length})</h3></div>
            {interviews.length === 0
              ? <div className="empty-state"><p>No interviews are scheduled.</p><span>If the company schedules something, it will appear here.</span></div>
              : (
                <div className="interview-cards">
                  {interviews.map((iv) => (
                    <div key={iv.id} className={`iv-card iv-${iv.status?.toLowerCase().replace(" ", "-")}`}>
                      <div className="iv-header">
                        <div>
                          <h4>{iv.job_title}</h4>
                          <p>{iv.company_name}</p>
                        </div>
                        <span className={`iv-badge ${iv.status === "Done" ? "iv-done" : iv.status === "Cancelled" ? "iv-cancelled" : "iv-scheduled"}`}>
                          {iv.status}
                        </span>
                      </div>
                      <div className="iv-details">
                        <span>📅 {new Date(iv.interview_date).toLocaleDateString("en-IN")}</span>
                        <span>⏰ {iv.interview_time}</span>
                        <span>🖥️ {iv.mode}</span>
                        {iv.venue && <span>📍 {iv.venue}</span>}
                      </div>
                      {iv.notes && <p className="iv-notes">📝 {iv.notes}</p>}
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        )}

        {/* ── FINAL SELECTIONS ── */}
        {activeTab === "selected" && (
          <div className="sd-card">
            <div className="card-header"><h3>🏆 Final Selections ({selections.length})</h3></div>
            {selections.length === 0
              ? <div className="empty-state"><p>No selection has been made yet.</p><span>Keep going!</span></div>
              : (
                <div className="selection-cards">
                  {selections.map((s) => (
                    <div key={s.id} className="sel-card">
                      <div className="sel-trophy">🏆</div>
                      <div className="sel-info">
                        <h4>{s.job_title}</h4>
                        <p>{s.company_name}</p>
                        <span>💰 {s.salary}</span>
                      </div>
                      <div className="sel-date">
                        <small>Selected on</small>
                        <p>{new Date(s.selected_at).toLocaleDateString("en-IN")}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        )}

        {/* ── STATS ── */}
        {/* {activeTab === "stats" && (
          <div className="sd-card">
            <div className="card-header"><h3>📊 My Stats</h3></div>
            <div className="stats-detail-grid">
              {[
                { val: applications.length,                                          label: "Total Applied", cls: "b-blue"   },
                { val: applications.filter(a => a.status === "Shortlisted").length, label: "Shortlisted",   cls: "b-amber"  },
                { val: interviews.length,                                            label: "Interviews",    cls: "b-purple" },
                { val: selections.length,                                            label: "Selected",      cls: "b-green"  },
                { val: applications.filter(a => a.status === "Rejected").length,    label: "Rejected",      cls: "b-red"    },
                { val: `${profile?.marks}%`,                                         label: "My Marks",      cls: "b-teal"   },
              ].map((s, i) => (
                <div key={i} className="stat-detail-card">
                  <h2>{s.val}</h2>
                  <p>{s.label}</p>
                  <div className="stat-bar">
                    <div className={`bar-fill ${s.cls}`}
                      style={{ width: `${Math.min(Number(String(s.val).replace("%", "")) * 10, 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )} */}
      </div>
    </div>
  );
}

export default StudentDashboard;
