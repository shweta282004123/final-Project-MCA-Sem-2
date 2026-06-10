import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./CompanyDashboard.css";

const BASE_URL = "http://localhost:7000";

const emptyJob = {
  title: "", department: "Engineering", type: "Full Time",
  location: "", salary: "", min_marks: "", deadline: "", description: ""
};

export default function CompanyDashboard() {
  const navigate = useNavigate();
  const company  = JSON.parse(localStorage.getItem("company") || "{}");
  const cid      = company.id;

  const [activeTab,    setActiveTab]    = useState("profile");
  const [profile,      setProfile]      = useState({});
  const [jobs,         setJobs]         = useState([]);
  const [shortlisted,  setShortlisted]  = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews,   setInterviews]   = useState([]);
  const [toast,        setToast]        = useState({ text: "", type: "" });
  const [loading,      setLoading]      = useState(true);

  const [jobForm,    setJobForm]    = useState(emptyJob);
  const [jobLoading, setJobLoading] = useState(false);
  const [editJobId,  setEditJobId]  = useState(null);

  const [selectedJobId, setSelectedJobId] = useState("");

  // Interview modal state
  const [ivModal,   setIvModal]   = useState(null); // { student_id, job_id, sname }
  const [ivForm,    setIvForm]    = useState({ interview_date: "", interview_time: "", mode: "Online", venue: "", notes: "" });
  const [ivLoading, setIvLoading] = useState(false);

  const [mailTo,      setMailTo]      = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody,    setMailBody]    = useState("");
  const [mailLoading, setMailLoading] = useState(false);

  useEffect(() => {
    if (!cid) { navigate("/company/login"); return; }
    fetchAll();
  }, []);

  // ── FETCH ALL DATA ─────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, j, sh, iv] = await Promise.all([
        fetch(`${BASE_URL}/company/profile/${cid}`).then(r => r.json()),
        fetch(`${BASE_URL}/company/${cid}/jobs`).then(r => r.json()),
        fetch(`${BASE_URL}/company/${cid}/shortlisted`).then(r => r.json()),
        fetch(`${BASE_URL}/interviews/company/${cid}`).then(r => r.json()).catch(() => []),
      ]);
      setProfile(p);
      setJobs(Array.isArray(j)  ? j  : []);
      setShortlisted(Array.isArray(sh) ? sh : []);
      setInterviews(Array.isArray(iv)  ? iv : []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [cid]);

  // Fetch applicants when job selection changes
  useEffect(() => {
    if (!selectedJobId) { setApplications([]); return; }
    fetch(`${BASE_URL}/applications/job/${selectedJobId}`)
      .then(r => r.json())
      .then(d => setApplications(Array.isArray(d) ? d : []))
      .catch(() => setApplications([]));
  }, [selectedJobId]);

  const showToast = (text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast({ text: "", type: "" }), 3000);
  };

  // Re-fetch applications for the currently selected job
  const refreshApplications = async (jobId) => {
    if (!jobId) return;
    try {
      const d = await fetch(`${BASE_URL}/applications/job/${jobId}`).then(r => r.json());
      setApplications(Array.isArray(d) ? d : []);
    } catch { /* ignore */ }
  };

  // ── PROFILE ────────────────────────────────────────────────
  const saveProfile = async () => {
    try {
      const res = await fetch(`${BASE_URL}/company/profile/${cid}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) showToast("Profile saved!");
      else showToast("Save failed", "error");
    } catch { showToast("Server error", "error"); }
  };

  const sendForVerify = async () => {
    try {
      const res = await fetch(`${BASE_URL}/company/profile/${cid}/verify`, { method: "PUT" });
      if (res.ok) { showToast("Sent for verification!"); setProfile(p => ({ ...p, status: "pending" })); }
      else showToast("Failed", "error");
    } catch { showToast("Server error", "error"); }
  };

  // ── JOB ────────────────────────────────────────────────────
  const handleJobSubmit = async (e) => {
    e.preventDefault();
    if (!jobForm.title || !jobForm.location || !jobForm.deadline) {
      showToast("Title, location, deadline required", "error"); return;
    }
    setJobLoading(true);
    try {
      const url    = editJobId ? `${BASE_URL}/job/update/${editJobId}` : `${BASE_URL}/job/add`;
      const method = editJobId ? "PUT" : "POST";
      const res    = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...jobForm, company_id: cid }),
      });
      if (res.ok) {
        showToast(editJobId ? "Job updated!" : "Job submitted to admin for approval");
        setJobForm(emptyJob); setEditJobId(null);
        fetchAll();
      } else showToast("Failed", "error");
    } catch { showToast("Server error", "error"); }
    finally { setJobLoading(false); }
  };

  const deleteJob = async (id) => {
    if (!window.confirm("Delete this job?")) return;
    try {
      await fetch(`${BASE_URL}/job/delete/${id}`, { method: "DELETE" });
      showToast("Job deleted"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  // ── SHORTLIST ──────────────────────────────────────────────
  const shortlistStudent = async (student_id, job_id) => {
    if (!window.confirm("Shortlist this student? A mail will be sent.")) return;
    try {
      const res  = await fetch(`${BASE_URL}/shortlist`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id, job_id }),
      });
      const data = await res.json();
      showToast(data.message, res.ok ? "success" : "error");
      if (res.ok) {
        // Refresh both global data AND current applications list
        await fetchAll();
        await refreshApplications(job_id);
      }
    } catch { showToast("Failed", "error"); }
  };

  // ── INTERVIEW MODAL OPEN ───────────────────────────────────
  const openIvModal = (student_id, job_id, sname) => {
    if (!student_id || !job_id) {
      showToast("Student ya Job ID nahi mila", "error");
      return;
    }
    setIvModal({ student_id, job_id, sname });
    setIvForm({ interview_date: "", interview_time: "", mode: "Online", venue: "", notes: "" });
  };

  // ── SCHEDULE INTERVIEW ─────────────────────────────────────
  const scheduleInterview = async () => {
    if (!ivForm.interview_date || !ivForm.interview_time) {
      showToast("Date and time required", "error"); return;
    }
    setIvLoading(true);

    // Save current job_id before closing modal
    const scheduledJobId = ivModal.job_id;

    try {
      const res  = await fetch(`${BASE_URL}/interviews/schedule`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...ivForm,
          student_id: ivModal.student_id,
          job_id:     ivModal.job_id,
          company_id: cid,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        showToast("Interview scheduled! Student notified ✉");
        setIvModal(null); // Close modal first

        // Fetch fresh data from server
        await fetchAll();

        // Also refresh applications list for the job that was just scheduled
        await refreshApplications(scheduledJobId);

        // Switch to interviews tab so user can see the new entry immediately
        setActiveTab("interviews");
      } else {
        showToast(data.message || "Scheduling failed", "error");
      }
    } catch {
      showToast("Server error", "error");
    } finally {
      setIvLoading(false);
    }
  };

  // ── SELECT STUDENT ─────────────────────────────────────────
  const selectStudent = async (student_id, job_id, sname) => {
    if (!window.confirm(`Select ${sname}? Offer mail will be sent.`)) return;
    try {
      const res  = await fetch(`${BASE_URL}/selections/select`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id, job_id, company_id: cid }),
      });
      const data = await res.json();
      showToast(data.message, res.ok ? "success" : "error");
      if (res.ok) {
        await fetchAll();
        await refreshApplications(job_id);
      }
    } catch { showToast("Failed", "error"); }
  };

  // ── MAIL ───────────────────────────────────────────────────
  const sendMail = async () => {
    if (!mailTo || !mailSubject || !mailBody) {
      showToast("All fields required", "error"); return;
    }
    setMailLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/mail/send`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: mailTo, subject: mailSubject, body: mailBody }),
      });
      if (res.ok) { showToast("Mail sent!"); setMailTo(""); setMailSubject(""); setMailBody(""); }
      else showToast("Mail failed", "error");
    } catch { showToast("Server error", "error"); }
    finally { setMailLoading(false); }
  };

  const prefillMail = (student) => {
    setMailTo(student.email);
    setMailSubject(`Regarding your application — ${student.job_title}`);
    setMailBody(`Dear ${student.sname},\n\nCongratulations! You have been shortlisted for the position of ${student.job_title} at ${profile.cname}.\n\nWe will contact you shortly.\n\nRegards,\n${profile.cname}`);
    setActiveTab("mail");
  };

  const tabs = [
    { key: "profile",      label: "Company Profile",  icon: "◈" },
    { key: "postjob",      label: "Post Job",          icon: "+" },
    { key: "myjobs",       label: "My Jobs",           icon: "◎", count: jobs.length },
    { key: "applications", label: "Applications",      icon: "📋" },
    { key: "shortlisted",  label: "Shortlisted",       icon: "★", count: shortlisted.length },
    { key: "interviews",   label: "Interviews",        icon: "📅", count: interviews.length },
    { key: "mail",         label: "Send Mail",         icon: "✉" },
  ];

  const pendingJobs = jobs.filter(j => !j.is_verified);
  const activeJobs  = jobs.filter(j => j.is_verified);

  return (
    <div className="cd-root">
      <div className="cd-ambient">
        <div className="cd-amb cd-amb1" /><div className="cd-amb cd-amb2" /><div className="cd-amb cd-amb3" />
      </div>

      {toast.text && (
        <div className={`cd-toast ${toast.type === "error" ? "cd-toast-error" : "cd-toast-success"}`}>
          <span className="cd-toast-dot" />{toast.text}
        </div>
      )}

      {/* ── INTERVIEW MODAL ──────────────────────────────── */}
      {ivModal && (
        <div className="modal-overlay" onClick={() => setIvModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Schedule Interview — {ivModal.sname}</h3>
              <button className="modal-close" onClick={() => setIvModal(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="cd-label">Interview Date *</label>
                <input className="cd-input" type="date"
                  value={ivForm.interview_date}
                  onChange={e => setIvForm({ ...ivForm, interview_date: e.target.value })} />
              </div>
              <div>
                <label className="cd-label">Interview Time *</label>
                <input className="cd-input" type="time"
                  value={ivForm.interview_time}
                  onChange={e => setIvForm({ ...ivForm, interview_time: e.target.value })} />
              </div>
              <div>
                <label className="cd-label">Mode</label>
                <select className="cd-input" value={ivForm.mode}
                  onChange={e => setIvForm({ ...ivForm, mode: e.target.value })}>
                  <option>Online</option>
                  <option>Offline</option>
                  <option>Phone</option>
                </select>
              </div>
              {ivForm.mode === "Offline" && (
                <div>
                  <label className="cd-label">Venue</label>
                  <input className="cd-input" placeholder="Office address or room"
                    value={ivForm.venue}
                    onChange={e => setIvForm({ ...ivForm, venue: e.target.value })} />
                </div>
              )}
              <div>
                <label className="cd-label">Notes (optional)</label>
                <textarea className="cd-input cd-textarea" rows={3}
                  placeholder="Bring resume, ID proof…"
                  value={ivForm.notes}
                  onChange={e => setIvForm({ ...ivForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel-modal" onClick={() => setIvModal(null)}>
                Cancel
              </button>
              <button className="btn-submit-apply" onClick={scheduleInterview} disabled={ivLoading}>
                {ivLoading ? "Scheduling…" : "📅 Schedule & Notify"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="cd-layout">
        {/* SIDEBAR */}
        <aside className="cd-sidebar">
          <div className="cd-brand">
            <div className="cd-brand-icon">{(profile.cname || "C").charAt(0).toUpperCase()}</div>
            <div>
              <div className="cd-brand-name">{profile.cname || "Company"}</div>
              <div className="cd-brand-sub">
                <span className={`cd-status-dot ${
                  profile.status === "verified" ? "cd-verified" :
                  profile.status === "pending"  ? "cd-pending"  : ""
                }`} />
                {profile.status === "verified" ? "Verified" :
                 profile.status === "pending"  ? "Pending"  : "Not Submitted"}
              </div>
            </div>
          </div>
          <nav className="cd-nav">
            {tabs.map(t => (
              <button key={t.key}
                className={`cd-nav-item ${activeTab === t.key ? "cd-nav-active" : ""}`}
                onClick={() => setActiveTab(t.key)}>
                <span className="cd-nav-icon">{t.icon}</span>
                <span className="cd-nav-label">{t.label}</span>
                {t.count !== undefined && <span className="cd-nav-badge">{t.count}</span>}
              </button>
            ))}
          </nav>
          <div className="cd-sidebar-footer">
            <button className="cd-footer-btn"
              onClick={() => { localStorage.removeItem("company"); navigate("/company/login"); }}>
              ← Logout
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <main className="cd-main">
          <div className="cd-topbar">
            <div>
              <h1 className="cd-page-title">{tabs.find(t => t.key === activeTab)?.label}</h1>
              <p className="cd-page-date">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long", year: "numeric", month: "long", day: "numeric"
                })}
              </p>
            </div>
            <div className="cd-topbar-right">
              <span className="cd-industry-tag">{profile.industry}</span>
            </div>
          </div>

          {loading ? (
            <div className="cd-loading"><div className="cd-loader" /><p>Loading…</p></div>
          ) : (
            <div className="cd-content">

              {/* ══ PROFILE ══ */}
              {activeTab === "profile" && (
                <div className="cd-pane">
                  {profile.status === "not_submitted" && <div className="cd-alert cd-alert-warn">⚠ Profile not submitted</div>}
                  {profile.status === "pending"       && <div className="cd-alert cd-alert-info">⏳ Admin verification pending</div>}
                  {profile.status === "verified"      && <div className="cd-alert cd-alert-success">✓ Profile verified — you can post job</div>}
                  <div className="cd-card">
                    <div className="cd-card-title">Basic Information</div>
                    <div className="cd-form-grid">
                      {[
                        { label: "Company Name", key: "cname",    readOnly: true },
                        { label: "Industry",     key: "industry", readOnly: true },
                        { label: "Company Size", key: "size"      },
                        { label: "Founded Year", key: "founded"   },
                        { label: "Website",      key: "website"   },
                        { label: "LinkedIn",     key: "linkedin"  },
                      ].map(f => (
                        <div className="cd-fg" key={f.key}>
                          <label className="cd-label">{f.label}</label>
                          <input className="cd-input" value={profile[f.key] || ""} readOnly={f.readOnly}
                            onChange={e => !f.readOnly && setProfile({ ...profile, [f.key]: e.target.value })} />
                        </div>
                      ))}
                      <div className="cd-fg cd-full">
                        <label className="cd-label">Description</label>
                        <textarea className="cd-input cd-textarea" rows={3} value={profile.description || ""}
                          onChange={e => setProfile({ ...profile, description: e.target.value })} />
                      </div>
                    </div>
                    <div className="cd-card-title" style={{ marginTop: 20 }}>Contact & Location</div>
                    <div className="cd-form-grid">
                      {[
                        { label: "NR Name",     key: "nrname",     readOnly: true },
                        { label: "Designation", key: "designation" },
                        { label: "Email",       key: "email",      readOnly: true },
                        { label: "Phone",       key: "phone"       },
                        { label: "City",        key: "city"        },
                        { label: "State",       key: "state"       },
                      ].map(f => (
                        <div className="cd-fg" key={f.key}>
                          <label className="cd-label">{f.label}</label>
                          <input className="cd-input" value={profile[f.key] || ""} readOnly={f.readOnly}
                            onChange={e => !f.readOnly && setProfile({ ...profile, [f.key]: e.target.value })} />
                        </div>
                      ))}
                    </div>
                    <div className="cd-card-title" style={{ marginTop: 20 }}>Legal Documents</div>
                    <div className="cd-form-grid">
                      {["gst", "cin", "pan"].map(k => (
                        <div className="cd-fg" key={k}>
                          <label className="cd-label">{k.toUpperCase()}</label>
                          <input className="cd-input" value={profile[k] || ""}
                            onChange={e => setProfile({ ...profile, [k]: e.target.value })} />
                        </div>
                      ))}
                    </div>
                    <div className="cd-form-actions">
                      <button className="cd-btn-outline" onClick={saveProfile}>💾 Save Profile</button>
                      <button className="cd-btn-primary" onClick={sendForVerify}
                        disabled={profile.status === "pending" || profile.status === "verified"}>
                        ✈ Send for Verification
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ POST JOB ══ */}
              {activeTab === "postjob" && (
                <div className="cd-pane">
                  {profile.status !== "verified" && (
                    <div className="cd-alert cd-alert-warn">⚠ Before job post make sure profile is verified</div>
                  )}
                  <div className="cd-card">
                    <div className="cd-card-title">{editJobId ? "Edit Job" : "Post New Job"}</div>
                    <form onSubmit={handleJobSubmit} noValidate>
                      <div className="cd-form-grid">
                        <div className="cd-fg cd-full">
                          <label className="cd-label">Job Title *</label>
                          <input className="cd-input" placeholder="e.g. Software Engineer" value={jobForm.title}
                            onChange={e => setJobForm({ ...jobForm, title: e.target.value })} />
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Department</label>
                          <select className="cd-input" value={jobForm.department}
                            onChange={e => setJobForm({ ...jobForm, department: e.target.value })}>
                            {["Engineering","Design","Marketing","Sales","Finance","HR","Operations"].map(d => <option key={d}>{d}</option>)}
                          </select>
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Job Type</label>
                          <select className="cd-input" value={jobForm.type}
                            onChange={e => setJobForm({ ...jobForm, type: e.target.value })}>
                            {["Full Time","Part Time","Internship","Contract","Remote"].map(t => <option key={t}>{t}</option>)}
                          </select>
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Location *</label>
                          <input className="cd-input" placeholder="e.g. Pune, Mumbai" value={jobForm.location}
                            onChange={e => setJobForm({ ...jobForm, location: e.target.value })} />
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Salary (LPA)</label>
                          <input className="cd-input" placeholder="e.g. 6-8 LPA" value={jobForm.salary}
                            onChange={e => setJobForm({ ...jobForm, salary: e.target.value })} />
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Min Marks (%)</label>
                          <input className="cd-input" type="number" min="0" max="100" placeholder="e.g. 60"
                            value={jobForm.min_marks}
                            onChange={e => setJobForm({ ...jobForm, min_marks: e.target.value })} />
                        </div>
                        <div className="cd-fg">
                          <label className="cd-label">Deadline *</label>
                          <input className="cd-input" type="date" value={jobForm.deadline}
                            onChange={e => setJobForm({ ...jobForm, deadline: e.target.value })} />
                        </div>
                        <div className="cd-fg cd-full">
                          <label className="cd-label">Job Description</label>
                          <textarea className="cd-input cd-textarea" rows={4}
                            placeholder="Requirements, responsibilities…"
                            value={jobForm.description}
                            onChange={e => setJobForm({ ...jobForm, description: e.target.value })} />
                        </div>
                      </div>
                      <div className="cd-form-actions">
                        <button type="button" className="cd-btn-outline"
                          onClick={() => { setJobForm(emptyJob); setEditJobId(null); }}>
                          Reset
                        </button>
                        <button type="submit" className="cd-btn-primary"
                          disabled={jobLoading || profile.status !== "verified"}>
                          {jobLoading ? "Posting…" : editJobId ? "Update Job" : "Submit to Admin →"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* ══ MY JOBS ══ */}
              {activeTab === "myjobs" && (
                <div className="cd-pane">
                  <div className="cd-stats-row">
                    {[
                      { val: jobs.length,        label: "Total Posted",     cls: "cd-kpi-purple" },
                      { val: activeJobs.length,  label: "Live / Verified",  cls: "cd-kpi-green"  },
                      { val: pendingJobs.length, label: "Pending Approval", cls: "cd-kpi-amber"  },
                    ].map((k, i) => (
                      <div key={i} className={`cd-kpi ${k.cls}`}>
                        <div className="cd-kpi-val">{k.val}</div>
                        <div className="cd-kpi-label">{k.label}</div>
                      </div>
                    ))}
                  </div>
                  {jobs.length === 0 ? (
                    <div className="cd-empty"><span>No jobs posted yet</span><p>Go to post job tab</p></div>
                  ) : (
                    <div className="cd-table-wrap">
                      <table className="cd-table">
                        <thead>
                          <tr><th>#</th><th>Title</th><th>Location</th><th>Salary</th><th>Deadline</th><th>Status</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          {jobs.map((j, i) => (
                            <tr key={j.id}>
                              <td className="cd-td-num">{i + 1}</td>
                              <td><span className="cd-td-name">{j.title}</span></td>
                              <td className="cd-td-muted">{j.location}</td>
                              <td><span className="cd-tag cd-tag-salary">{j.salary}</span></td>
                              <td className="cd-td-muted">{new Date(j.deadline).toLocaleDateString("en-IN")}</td>
                              <td>
                                <span className={`cd-badge ${j.is_verified ? "cd-badge-verified" : "cd-badge-pending"}`}>
                                  {j.is_verified ? "✓ Live" : "⏳ Pending"}
                                </span>
                              </td>
                              <td className="cd-td-actions">
                                <button className="cd-btn-edit" onClick={() => {
                                  setEditJobId(j.id);
                                  setJobForm({
                                    title: j.title, department: j.department || "Engineering",
                                    type: j.type || "Full Time", location: j.location,
                                    salary: j.salary, min_marks: j.min_marks,
                                    deadline: j.deadline?.slice(0, 10) || "",
                                    description: j.description || ""
                                  });
                                  setActiveTab("postjob");
                                }}>Edit</button>
                                <button className="cd-btn-del" onClick={() => deleteJob(j.id)}>Delete</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ══ APPLICATIONS ══ */}
              {activeTab === "applications" && (
                <div className="cd-pane">
                  <div className="cd-card">
                    <div className="cd-card-title">View Applications by Job</div>
                    <div className="cd-fg" style={{ marginBottom: 20 }}>
                      <label className="cd-label">Select Job</label>
                      <select className="cd-input" value={selectedJobId}
                        onChange={e => setSelectedJobId(e.target.value)}>
                        <option value="">— Choose a job —</option>
                        {jobs.filter(j => j.is_verified).map(j => (
                          <option key={j.id} value={j.id}>{j.title}</option>
                        ))}
                      </select>
                    </div>

                    {!selectedJobId ? (
                      <p style={{ color: "var(--cd-muted, #888)" }}>Select a job to view applicants.</p>
                    ) : applications.length === 0 ? (
                      <div className="cd-empty"><span>No applications yet</span></div>
                    ) : (
                      <div className="cd-table-wrap" style={{ overflowX: "auto" }}>
                        <table className="cd-table" style={{ minWidth: 1200, fontSize: 13 }}>
                          <thead>
                            <tr>
                              <th>#</th><th>Name</th><th>Branch</th><th>Email</th><th>Phone</th>
                              <th>10th %</th><th>12th %</th><th>Graduation</th>
                              <th>Skills</th><th>Experience</th><th>Resume</th>
                              <th>Status</th><th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {applications.map((a, i) => (
                              <tr key={a.id}>
                                <td className="cd-td-num">{i + 1}</td>
                                <td><span className="cd-td-name">{a.sname}</span></td>
                                <td><span className="cd-tag cd-tag-branch">{a.branch || "—"}</span></td>
                                <td className="cd-td-muted" style={{ fontSize: 12 }}>{a.email}</td>
                                <td className="cd-td-muted">{a.phone || "—"}</td>
                                <td>
                                  {a.marks_10
                                    ? <span className={`cd-badge ${Number(a.marks_10) >= 60 ? "cd-badge-verified" : "cd-badge-pending"}`}>{a.marks_10}%</span>
                                    : <span className="cd-td-muted">—</span>}
                                </td>
                                <td>
                                  {a.marks_12
                                    ? <span className={`cd-badge ${Number(a.marks_12) >= 60 ? "cd-badge-verified" : "cd-badge-pending"}`}>{a.marks_12}%</span>
                                    : <span className="cd-td-muted">—</span>}
                                </td>
                                <td>
                                  {a.grad_marks
                                    ? <span className={`cd-badge ${Number(a.grad_marks) >= 6.0 ? "cd-badge-verified" : "cd-badge-pending"}`}>{a.grad_marks}</span>
                                    : <span className="cd-td-muted">—</span>}
                                </td>
                                <td style={{ maxWidth: 130 }}>
                                  <span title={a.skills || ""} style={{
                                    display: "block", whiteSpace: "nowrap",
                                    overflow: "hidden", textOverflow: "ellipsis",
                                    fontSize: 12, color: "var(--cd-muted, #888)"
                                  }}>{a.skills || "—"}</span>
                                </td>
                                <td style={{ maxWidth: 140 }}>
                                  <span title={a.experience || ""} style={{
                                    display: "block", whiteSpace: "nowrap",
                                    overflow: "hidden", textOverflow: "ellipsis",
                                    fontSize: 12, color: "var(--cd-muted, #888)"
                                  }}>{a.experience || "—"}</span>
                                </td>
                                <td>
                                  {a.resume_path
                                    ? <a href={`${BASE_URL}/${a.resume_path}`} target="_blank" rel="noreferrer" className="resume-link">📄 View</a>
                                    : "—"}
                                </td>
                                <td>
                                  <span className={`cd-badge ${
                                    ["Shortlisted","Interview Scheduled","Selected"].includes(a.status)
                                      ? "cd-badge-verified" : "cd-badge-pending"
                                  }`}>{a.status}</span>
                                </td>
                                <td className="cd-td-actions">
                                  {a.status === "Applied" && (
                                    <button className="cd-btn-edit"
                                      onClick={() => shortlistStudent(a.student_id, selectedJobId)}>
                                      ⭐ Shortlist
                                    </button>
                                  )}
                                  {a.status === "Shortlisted" && (
                                    <button className="cd-btn-edit"
                                      onClick={() => openIvModal(a.student_id, Number(selectedJobId), a.sname)}>
                                      📅 Interview
                                    </button>
                                  )}
                                  {a.status === "Interview Scheduled" && (
                                    <button className="cd-btn-edit" style={{ background: "#16a34a" }}
                                      onClick={() => selectStudent(a.student_id, Number(selectedJobId), a.sname)}>
                                      🏆 Select
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ══ SHORTLISTED ══ */}
              {activeTab === "shortlisted" && (
                <div className="cd-pane">
                  {shortlisted.length === 0 ? (
                    <div className="cd-empty">
                      <span>No shortlisted students yet</span>
                      <p>Go to Applications tab</p>
                    </div>
                  ) : (
                    <div className="cd-table-wrap">
                      <table className="cd-table">
                        <thead>
                          <tr><th>#</th><th>Student</th><th>Email</th><th>Branch</th><th>Job</th><th>Date</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                          {shortlisted.map((sh, i) => (
                            <tr key={sh.id}>
                              <td className="cd-td-num">{i + 1}</td>
                              <td><span className="cd-td-name">{sh.sname}</span></td>
                              <td className="cd-td-muted">{sh.email}</td>
                              <td><span className="cd-tag cd-tag-branch">{sh.branch}</span></td>
                              <td>{sh.job_title}</td>
                              <td className="cd-td-muted">
                                {new Date(sh.shortlisted_at).toLocaleDateString("en-IN")}
                              </td>
                              <td>
                                <button className="cd-btn-mail" onClick={() => prefillMail(sh)}>
                                  ✉ Mail
                                </button>
                                {/* ✅ FIX: sh.job_id directly use karo — dropdown ki zaroorat nahi */}
                                <button className="cd-btn-edit" style={{ marginLeft: 6 }}
                                  onClick={() => openIvModal(sh.student_id, sh.job_id, sh.sname)}>
                                  📅 Interview
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ══ INTERVIEWS ══ */}
              {activeTab === "interviews" && (
                <div className="cd-pane">
                  {interviews.length === 0 ? (
                    <div className="cd-empty"><span>No interviews scheduled yet</span></div>
                  ) : (
                    <div className="cd-table-wrap">
                      <table className="cd-table">
                        <thead>
                          <tr>
                            <th>#</th><th>Student</th><th>Branch</th><th>Job</th>
                            <th>Date</th><th>Time</th><th>Mode</th><th>Status</th><th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {interviews.map((iv, i) => (
                            <tr key={iv.id}>
                              <td className="cd-td-num">{i + 1}</td>
                              <td><span className="cd-td-name">{iv.sname}</span></td>
                              <td><span className="cd-tag cd-tag-branch">{iv.branch}</span></td>
                              <td>{iv.job_title}</td>
                              <td className="cd-td-muted">
                                {new Date(iv.interview_date).toLocaleDateString("en-IN")}
                              </td>
                              <td>{iv.interview_time}</td>
                              <td><span className="cd-badge cd-badge-pending">{iv.mode}</span></td>
                              <td>
                                <span className={`cd-badge ${
                                  iv.status === "Done"      ? "cd-badge-verified" :
                                  iv.status === "Cancelled" ? "cd-badge-pending"  :
                                  "cd-badge-pending"
                                }`}>{iv.status}</span>
                              </td>
                              <td className="cd-td-actions">
                                {iv.status === "Scheduled" && (
                                  <>
                                    <button className="cd-btn-edit" style={{ background: "#16a34a" }}
                                      onClick={() => selectStudent(iv.student_id, iv.job_id, iv.sname)}>
                                      🏆 Select
                                    </button>
                                    <button className="cd-btn-del" onClick={async () => {
                                      await fetch(`${BASE_URL}/interviews/${iv.id}`, { method: "DELETE" });
                                      showToast("Interview cancelled");
                                      fetchAll();
                                    }}>Cancel</button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ══ MAIL ══ */}
              {activeTab === "mail" && (
                <div className="cd-pane">
                  <div className="cd-card">
                    <div className="cd-card-title">Compose Mail</div>
                    <div className="cd-mail-shortcuts">
                      {shortlisted.map(sh => (
                        <button key={sh.id} className="cd-mail-chip"
                          onClick={() => setMailTo(sh.email)}>
                          {sh.sname}
                        </button>
                      ))}
                    </div>
                    <div className="cd-form-grid" style={{ marginTop: 16 }}>
                      <div className="cd-fg cd-full">
                        <label className="cd-label">To *</label>
                        <input className="cd-input" placeholder="student@email.com"
                          value={mailTo} onChange={e => setMailTo(e.target.value)} />
                      </div>
                      <div className="cd-fg cd-full">
                        <label className="cd-label">Subject *</label>
                        <input className="cd-input" placeholder="Mail subject"
                          value={mailSubject} onChange={e => setMailSubject(e.target.value)} />
                      </div>
                      <div className="cd-fg cd-full">
                        <label className="cd-label">Message *</label>
                        <textarea className="cd-input cd-textarea" rows={8}
                          value={mailBody} onChange={e => setMailBody(e.target.value)} />
                      </div>
                    </div>
                    <div className="cd-form-actions">
                      <button className="cd-btn-outline"
                        onClick={() => { setMailTo(""); setMailSubject(""); setMailBody(""); }}>
                        Clear
                      </button>
                      <button className="cd-btn-primary" onClick={sendMail} disabled={mailLoading}>
                        {mailLoading ? "Sending…" : "✈ Send Mail"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </main>
      </div>
    </div>
  );
}
