import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const BASE_URL = "http://localhost:7000";

const emptyJob = { title: "", company_id: "", description: "", location: "", salary: "", min_marks: "", deadline: "" };
const emptyCompany = { name: "", hr_name: "", email: "", industry_type: "", min_marks: "", deadline: "" };

function AdminDashboard() {
  const navigate = useNavigate();

  const [students,    setStudents]    = useState([]);
  const [companies,   setCompanies]   = useState([]);
  const [jobs,        setJobs]        = useState([]);
  const [shortlisted, setShortlisted] = useState([]);
  const [pendingJobs, setPendingJobs] = useState([]);
  const [selections,  setSelections]  = useState([]);
  const [activeTab,   setActiveTab]   = useState("stats");
  const [loading,     setLoading]     = useState(true);
  const [toast,       setToast]       = useState({ text: "", type: "" });

  const [jobForm,         setJobForm]         = useState(emptyJob);
  const [showJobForm,     setShowJobForm]      = useState(false);
  const [editJobId,       setEditJobId]        = useState(null);
  const [jobLoading,      setJobLoading]       = useState(false);

  const [companyForm,     setCompanyForm]     = useState(emptyCompany);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [editCompanyId,   setEditCompanyId]   = useState(null);
  const [companyLoading,  setCompanyLoading]  = useState(false);

  const [editStudentId,   setEditStudentId]   = useState(null);
  const [editStudentData, setEditStudentData] = useState({});

  const [verifyCompanyFilter, setVerifyCompanyFilter] = useState("");
  const [studentSearch,       setStudentSearch]       = useState("");
  const [companySearch,       setCompanySearch]       = useState("");
  const [jobSearch,           setJobSearch]           = useState("");

  const [pendingCompanies, setPendingCompanies] = useState([]);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const safe = (p) => p.catch(() => []);

     const [s, c, j, sh, pj, sel, _report, pc] = await Promise.all([
  safe(fetch(`${BASE_URL}/student`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/company`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/job/`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/shortlist`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/job/pending`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/selections`).then(r => r.json())),
  safe(fetch(`${BASE_URL}/report`).then(r => r.json())),        // ✅ _report (unused)
  safe(fetch(`${BASE_URL}/company/pending-verify`).then(r => r.json())), // ✅ pc
]);

      setStudents(Array.isArray(s)   ? s   : []);
      setCompanies(Array.isArray(c)  ? c   : []);
      setJobs(Array.isArray(j)       ? j   : []);
      setShortlisted(Array.isArray(sh)  ? sh  : []);
      setPendingJobs(Array.isArray(pj)  ? pj  : []);
      setSelections(Array.isArray(sel)  ? sel : []);
      setPendingCompanies(Array.isArray(pc) ? pc : []);

      console.log("Pending Companies:", pc);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const showToast = (text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast({ text: "", type: "" }), 3000);
  };

  // ── STUDENT ──────────────────────────────────────────────────
  const deleteStudent = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      const res = await fetch(`${BASE_URL}/student/delete/${id}`, { method: "DELETE" });
      const data = await res.json();
      showToast(data.message); fetchAll();
    } catch { showToast("Delete failed", "error"); }
  };

  const saveStudent = async (id) => {
    try {
      const res = await fetch(`${BASE_URL}/student/update/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editStudentData),
      });
      const data = await res.json();
      if (res.ok) { showToast("Student updated"); setEditStudentId(null); fetchAll(); }
      else showToast(data.message, "error");
    } catch { showToast("Server error", "error"); }
  };

  // ── COMPANY ──────────────────────────────────────────────────
  const deleteCompany = async (id) => {
    if (!window.confirm("Delete this company?")) return;
    try {
      await fetch(`${BASE_URL}/company/delete/${id}`, { method: "DELETE" });
      showToast("Company deleted"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  const verifyCompanyProfile = async (id) => {
    try {
      await fetch(`${BASE_URL}/company/${id}/admin-verify`, { method: "PUT" });
      showToast("Company profile verified ✅"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  const rejectCompanyProfile = async (id) => {
    try {
      await fetch(`${BASE_URL}/company/${id}/admin-reject`, { method: "PUT" });
      showToast("Company rejected"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    const { name, hr_name, email, industry_type, min_marks, deadline } = companyForm;
    if (!name || !hr_name || !email || !industry_type || !min_marks || !deadline) {
      showToast("All fields required", "error"); return;
    }
    setCompanyLoading(true);
    try {
      const url    = editCompanyId ? `${BASE_URL}/company/update/${editCompanyId}` : `${BASE_URL}/company/add`;
      const method = editCompanyId ? "PUT" : "POST";
      const res    = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(companyForm) });
      const data   = await res.json();
      if (res.ok) { showToast(editCompanyId ? "Updated" : "Added"); setCompanyForm(emptyCompany); setShowCompanyForm(false); setEditCompanyId(null); fetchAll(); }
      else showToast(data.message, "error");
    } catch { showToast("Server error", "error"); }
    finally { setCompanyLoading(false); }
  };

  // ── JOB ──────────────────────────────────────────────────────
  const deleteJob = async (id) => {
    if (!window.confirm("Delete this job?")) return;
    try {
      await fetch(`${BASE_URL}/job/delete/${id}`, { method: "DELETE" });
      showToast("Job deleted"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    const { title, company_id, description, location, salary, min_marks, deadline } = jobForm;
    if (!title || !company_id || !description || !location || !salary || !min_marks || !deadline) {
      showToast("All fields required", "error"); return;
    }
    setJobLoading(true);
    try {
      const url    = editJobId ? `${BASE_URL}/job/update/${editJobId}` : `${BASE_URL}/job/add`;
      const method = editJobId ? "PUT" : "POST";
      const res    = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(jobForm) });
      const data   = await res.json();
      if (res.ok) { showToast(editJobId ? "Updated" : "Posted"); setJobForm(emptyJob); setShowJobForm(false); setEditJobId(null); fetchAll(); }
      else showToast(data.message, "error");
    } catch { showToast("Server error", "error"); }
    finally { setJobLoading(false); }
  };

  // ── VERIFY JOB ───────────────────────────────────────────────
  const verifyJob = async (job_id) => {
    try {
      const res = await fetch(`${BASE_URL}/job/verify/${job_id}`, { method: "PUT" });
      const data = await res.json();
      if (res.ok) { showToast("Job verified & published ✅"); fetchAll(); }
      else showToast(data.message, "error");
    } catch { showToast("Failed", "error"); }
  };

  const rejectJob = async (job_id) => {
    if (!window.confirm("Reject and delete this job?")) return;
    try {
      await fetch(`${BASE_URL}/job/delete/${job_id}`, { method: "DELETE" });
      showToast("Job rejected"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  // ── SHORTLIST ────────────────────────────────────────────────
  const shortlistStudent = async (student_id, job_id) => {
    if (!job_id) { showToast("Select a job first", "error"); return; }
    try {
      const res = await fetch(`${BASE_URL}/shortlist`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id, job_id })
      });
      const data = await res.json();
      showToast(data.message, res.ok ? "success" : "error");
      if (res.ok) fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  const removeShortlist = async (id) => {
    try {
      await fetch(`${BASE_URL}/shortlist/remove/${id}`, { method: "DELETE" });
      showToast("Removed"); fetchAll();
    } catch { showToast("Failed", "error"); }
  };

  // ── DERIVED ──────────────────────────────────────────────────
  const pendingCompanyFilters = [...new Map(pendingJobs.map(j => [j.company_id, { id: j.company_id, name: j.company_name }])).values()];
  const filteredPending       = verifyCompanyFilter ? pendingJobs.filter(j => String(j.company_id) === verifyCompanyFilter) : pendingJobs;

  const selectionsByCompany = selections.reduce((acc, s) => {
    const key = s.company_name;
    if (!acc[key]) acc[key] = { company_id: s.company_id, students: [] };
    acc[key].students.push(s);
    return acc;
  }, {});

  const placementRate   = students.length ? ((shortlisted.length / students.length) * 100).toFixed(1) : 0;
  const topStudent      = [...students].sort((a, b) => b.marks - a.marks)[0];
  const branchCount     = [...new Set(students.map(s => s.branch))].length;
  const industryCount   = [...new Set(companies.map(c => c.industry_type))].length;

  const filteredStudents  = students.filter(s =>
    s.sname?.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.email?.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.branch?.toLowerCase().includes(studentSearch.toLowerCase())
  );
  const filteredCompanies = companies.filter(c =>
    c.name?.toLowerCase().includes(companySearch.toLowerCase()) ||
    c.industry_type?.toLowerCase().includes(companySearch.toLowerCase())
  );
  const filteredJobs      = jobs.filter(j =>
    j.title?.toLowerCase().includes(jobSearch.toLowerCase()) ||
    j.company_name?.toLowerCase().includes(jobSearch.toLowerCase())
  );

  const recentActivity = [
    ...students.slice(-3).map(s   => ({ icon: "S", text: s.sname,     sub: s.branch,       color: "act-purple" })),
    ...companies.slice(-2).map(c  => ({ icon: "C", text: c.name,       sub: c.industry_type,color: "act-green"  })),
    ...shortlisted.slice(-2).map(sh=>({ icon: "★", text: sh.sname,     sub: sh.job_title,   color: "act-pink"   })),
    ...selections.slice(-2).map(sel=>({ icon: "🏆", text: sel.sname,   sub: sel.company_name,color: "act-amber" })),
  ].slice(0, 8);

  const tabs = [
    { key: "stats",       label: "Overview",          icon: "◈" },
    { key: "students",    label: "Students",           icon: "◉", count: students.length },
    { key: "companies",   label: "Companies",          icon: "◈", count: companies.length },
    { key: "compVerify",  label: "Company Verify",     icon: "✓", count: pendingCompanies.length, alert: pendingCompanies.length > 0 },
    { key: "jobs",        label: "Jobs",               icon: "◎", count: jobs.length },
    { key: "verify",      label: "Job Verify",         icon: "◇", count: pendingJobs.length, alert: pendingJobs.length > 0 },
    { key: "shortlisted", label: "Shortlisted",        icon: "★", count: shortlisted.length },
    { key: "selections",  label: "Final Selections",   icon: "🏆", count: selections.length },
    { key: "report",      label: "Report",             icon: "📋" },
  ];

  return (
    <div className="ad-root">
      <div className="ad-ambient">
        <div className="amb amb1" /><div className="amb amb2" /><div className="amb amb3" />
      </div>
      {toast.text && (
        <div className={`ad-toast ${toast.type === "error" ? "toast-error" : "toast-success"}`}>
          <span className="toast-dot" />{toast.text}
        </div>
      )}

      <div className="ad-layout">
        {/* ── SIDEBAR ── */}
        <aside className="ad-sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">JB</div>
            <div>
              <div className="brand-name">JobBridge</div>
              <div className="brand-sub">Admin Portal</div>
            </div>
          </div>
          <nav className="sidebar-nav">
            {tabs.map(t => (
              <button key={t.key} className={`nav-item ${activeTab === t.key ? "nav-active" : ""}`}
                onClick={() => setActiveTab(t.key)}>
                <span className="nav-icon">{t.icon}</span>
                <span className="nav-label">{t.label}</span>
                {t.count !== undefined && <span className={`nav-badge ${t.alert ? "badge-alert" : ""}`}>{t.count}</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <button className="sidebar-home-btn" onClick={() => navigate("/")}>← Back to Home</button>
            <button className="sidebar-refresh-btn" onClick={fetchAll}>↺ Refresh</button>
          </div>
        </aside>

        {/* ── MAIN ── */}
        <main className="ad-main">
          <div className="main-topbar">
            <div>
              <h1 className="page-title">{tabs.find(t => t.key === activeTab)?.label}</h1>
              <p className="page-date">{new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
            <div className="topbar-stats">
              <span className="ts-item"><span className="ts-num">{students.length}</span> students</span>
              <span className="ts-sep">·</span>
              <span className="ts-item"><span className="ts-num">{selections.length}</span> selected</span>
              <span className="ts-sep">·</span>
              <span className="ts-item ts-placement"><span className="ts-num">{placementRate}%</span> placed</span>
            </div>
          </div>

          {loading ? (
            <div className="loading-state"><div className="loader-ring" /><p>Loading…</p></div>
          ) : (
            <div className="main-content">

              {/* ══ OVERVIEW ══ */}
              {activeTab === "stats" && (
                <div className="overview-grid">
                  <div className="kpi-row">
                    {[
                      { val: students.length,    label: "Students",         sub: `${branchCount} branches`,    cls: "kpi-purple", icon: "◉" },
                      { val: companies.length,   label: "Companies",        sub: `${industryCount} industries`,cls: "kpi-green",  icon: "◈" },
                      { val: jobs.length,        label: "Active Jobs",      sub: "verified",                   cls: "kpi-amber",  icon: "◎" },
                      { val: shortlisted.length, label: "Shortlisted",      sub: `${placementRate}% rate`,     cls: "kpi-pink",   icon: "★" },
                      { val: selections.length,  label: "Finally Selected", sub: "by companies",               cls: "kpi-teal",   icon: "🏆" },
                      { val: pendingJobs.length, label: "Pending Jobs",     sub: "awaiting approval",          cls: "kpi-orange", icon: "◇" },
                    ].map((k, i) => (
                      <div key={i} className={`kpi-card ${k.cls}`} style={{ animationDelay: `${i * 0.06}s` }}>
                        <div className="kpi-top"><span className="kpi-icon">{k.icon}</span><span className="kpi-val">{k.val}</span></div>
                        <div className="kpi-label">{k.label}</div>
                        <div className="kpi-sub">{k.sub}</div>
                      </div>
                    ))}
                  </div>

                  <div className="ov-card ov-spotlight">
                    <div className="ov-card-label">Top Performer</div>
                    {topStudent ? (
                      <div className="spotlight-body">
                        <div className="spot-avatar">{topStudent.sname.charAt(0).toUpperCase()}</div>
                        <div className="spot-info">
                          <div className="spot-name">{topStudent.sname}</div>
                          <div className="spot-meta">{topStudent.branch} · {topStudent.email}</div>
                          <div className="spot-marks-bar">
                            <div className="spot-bar-fill" style={{ width: `${topStudent.marks}%` }} />
                            <span>{topStudent.marks}%</span>
                          </div>
                        </div>
                      </div>
                    ) : <p className="ov-empty">No students</p>}
                  </div>

                  <div className="ov-card">
                    <div className="ov-card-label">Branch Distribution</div>
                    {students.length === 0 ? <p className="ov-empty">No data</p> : (() => {
                      const map = {};
                      students.forEach(s => { map[s.branch] = (map[s.branch] || 0) + 1; });
                      return Object.entries(map).sort((a,b) => b[1]-a[1]).map(([b, n]) => (
                        <div key={b} className="dist-row">
                          <span className="dist-label">{b}</span>
                          <div className="dist-track"><div className="dist-fill dist-purple" style={{ width: `${(n/students.length)*100}%` }} /></div>
                          <span className="dist-count">{n}</span>
                        </div>
                      ));
                    })()}
                  </div>

                  <div className="ov-card ov-activity">
                    <div className="ov-card-label">Recent Activity</div>
                    {recentActivity.map((a, i) => (
                      <div key={i} className="act-row">
                        <span className={`act-dot ${a.color}`}>{a.icon}</span>
                        <div className="act-text">
                          <span className="act-main">{a.text}</span>
                          <span className="act-sub">{a.sub}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="ov-card ov-actions">
                    <div className="ov-card-label">Quick Actions</div>
                    <div className="qa-grid">
                      <button className="qa-pill" onClick={() => setActiveTab("students")}>◉ Students</button>
                      <button className="qa-pill" onClick={() => setActiveTab("compVerify")}>✓ Company Verify {pendingCompanies.length > 0 && <span className="qa-badge">{pendingCompanies.length}</span>}</button>
                      <button className="qa-pill qa-alert" onClick={() => setActiveTab("verify")}>◇ Job Verify {pendingJobs.length > 0 && <span className="qa-badge">{pendingJobs.length}</span>}</button>
                      <button className="qa-pill" onClick={() => setActiveTab("shortlisted")}>★ Shortlisted</button>
                      <button className="qa-pill" onClick={() => setActiveTab("selections")}>🏆 Selections</button>
                      <button className="qa-pill" onClick={() => setActiveTab("report")}>📋 Report</button>
                      <button className="qa-pill" onClick={fetchAll}>↺ Refresh</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ STUDENTS ══ */}
              {activeTab === "students" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block"><h2 className="pane-title">All Students</h2><span className="pane-count">{filteredStudents.length}</span></div>
                    <input className="search-input" placeholder="Search name, email, branch…" value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
                  </div>
                  {filteredStudents.length === 0 ? <div className="empty-pane"><span>No students found</span></div> : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Branch</th><th>Actions</th></tr></thead>
                        <tbody>
                          {filteredStudents.map((s, i) =>
                            editStudentId === s.id ? (
                              <tr key={s.id} className="row-editing">
                                <td>{i + 1}</td>
                                <td><input className="cell-input" value={editStudentData.sname} onChange={e => setEditStudentData({ ...editStudentData, sname: e.target.value })} /></td>
                                <td className="td-muted">{s.email}</td>
                                <td><input className="cell-input" value={editStudentData.phone} onChange={e => setEditStudentData({ ...editStudentData, phone: e.target.value })} /></td>
                                <td><input className="cell-input" value={editStudentData.branch} onChange={e => setEditStudentData({ ...editStudentData, branch: e.target.value })} /></td>
                                <td><input className="cell-input w-60" type="number" value={editStudentData.marks} onChange={e => setEditStudentData({ ...editStudentData, marks: e.target.value })} /></td>
                                <td>—</td>
                                <td className="td-actions">
                                  <button className="btn-save" onClick={() => saveStudent(s.id)}>Save</button>
                                  <button className="btn-cancel" onClick={() => setEditStudentId(null)}>Cancel</button>
                                </td>
                              </tr>
                            ) : (
                              <tr key={s.id}>
                                <td className="td-num">{i + 1}</td>
                                <td><span className="td-name">{s.sname}</span></td>
                                <td className="td-muted">{s.email}</td>
                                <td>{s.phone}</td>
                                <td><span className="tag tag-branch">{s.branch}</span></td>
                                <td className="td-actions">
                                  <button className="btn-edit" onClick={() => { setEditStudentId(s.id); setEditStudentData({ sname: s.sname, phone: s.phone, branch: s.branch, address: s.address }); }}>Edit</button>
                                  <button className="btn-del" onClick={() => deleteStudent(s.id)}>Delete</button>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ══ COMPANIES ══ */}
              {activeTab === "companies" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block"><h2 className="pane-title">Companies</h2><span className="pane-count">{filteredCompanies.length}</span></div>
                    <div className="pane-header-right">
                      <input className="search-input" placeholder="Search company…" value={companySearch} onChange={e => setCompanySearch(e.target.value)} />
                      <button className="btn-primary" onClick={() => { setShowCompanyForm(!showCompanyForm); setEditCompanyId(null); setCompanyForm(emptyCompany); }}>
                        {showCompanyForm ? "✕ Close" : "+ Add"}
                      </button>
                    </div>
                  </div>
                  {showCompanyForm && (
                    <div className="form-card">
                      <div className="form-card-title">{editCompanyId ? "Edit Company" : "Add Company"}</div>
                      <form onSubmit={handleCompanySubmit} noValidate>
                        <div className="form-grid">
                          {[{ label: "Company Name", key: "name", type: "text", ph: "TCS, Infosys" }, { label: "HR Name", key: "hr_name", type: "text", ph: "HR name" }, { label: "Email", key: "email", type: "email", ph: "hr@company.com" }, { label: "Industry", key: "industry_type", type: "text", ph: "IT, Finance" }, { label: "Min Marks (%)", key: "min_marks", type: "number", ph: "60" }, { label: "Deadline", key: "deadline", type: "date", ph: "" }].map(f => (
                            <div className="form-field" key={f.key}>
                              <label className="form-label">{f.label}</label>
                              <input className="form-input" type={f.type} placeholder={f.ph} value={companyForm[f.key]} onChange={e => setCompanyForm({ ...companyForm, [f.key]: e.target.value })} />
                            </div>
                          ))}
                        </div>
                        <div className="form-actions">
                          <button type="button" className="btn-ghost" onClick={() => setShowCompanyForm(false)}>Cancel</button>
                          <button type="submit" className="btn-primary" disabled={companyLoading}>{companyLoading ? "Saving…" : editCompanyId ? "Update" : "Add Company"}</button>
                        </div>
                      </form>
                    </div>
                  )}
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>#</th><th>Company</th><th>HR</th><th>Email</th><th>Industry</th><th>Status</th><th>Actions</th></tr></thead>
                      <tbody>
                        {filteredCompanies.map((c, i) => (
                          <tr key={c.company_id}>
                            <td className="td-num">{i + 1}</td>
                            <td><span className="td-name">{c.name}</span></td>
                            <td>{c.hr_name}</td>
                            <td className="td-muted">{c.email}</td>
                            <td><span className="tag tag-industry">{c.industry_type}</span></td>
                            <td><span className={`marks-chip ${c.status === "verified" ? "marks-hi" : c.status === "pending" ? "marks-mid" : "marks-lo"}`}>{c.status || "not_submitted"}</span></td>
                            <td className="td-actions">
                              <button className="btn-edit" onClick={() => { setEditCompanyId(c.company_id); setCompanyForm({ name: c.name, hr_name: c.hr_name, email: c.email, industry_type: c.industry_type, min_marks: c.min_marks, deadline: c.deadline?.slice(0,10)||"" }); setShowCompanyForm(true); }}>Edit</button>
                              <button className="btn-del" onClick={() => deleteCompany(c.company_id)}>Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ══ COMPANY VERIFY ══ */}
              {activeTab === "compVerify" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block">
                      <h2 className="pane-title">Company Profile Verification</h2>
                      <span className={`pane-count ${pendingCompanies.length > 0 ? "count-alert" : ""}`}>{pendingCompanies.length}</span>
                    </div>
                  </div>
                  {pendingCompanies.length === 0 ? (
                    <div className="empty-pane empty-verify">
                      <div className="verify-done-icon">✓</div>
                      <span>There are no pending companies.</span>
                    </div>
                  ) : (
                    <div className="verify-grid">
                      {pendingCompanies.map(c => (
                        <div className="verify-card" key={c.id}>
                          <div className="vc-header">
                            <div>
                              <div className="vc-title">{c.cname}</div>
                              <div className="vc-company">{c.industry} · {c.city}, {c.state}</div>
                            </div>
                            <span className="vc-badge">Pending</span>
                          </div>
                          <div className="vc-meta">
                            <span>👤 {c.nrname}</span>
                            <span>✉ {c.email}</span>
                            <span>📞 {c.phone}</span>
                          </div>
                          <div className="vc-meta" style={{ marginTop: 4 }}>
                            {c.gst  && <span>GST: {c.gst}</span>}
                            {c.cin  && <span>CIN: {c.cin}</span>}
                            {c.pan  && <span>PAN: {c.pan}</span>}
                          </div>
                          {c.description && <p className="vc-desc">{c.description}</p>}
                          <div className="vc-actions">
                            <button className="btn-verify" onClick={() => verifyCompanyProfile(c.id)}>✓ Verify Company</button>
                            <button className="btn-reject" onClick={() => rejectCompanyProfile(c.id)}>✕ Reject</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ══ JOBS ══ */}
              {activeTab === "jobs" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block"><h2 className="pane-title">Job Listings</h2><span className="pane-count">{filteredJobs.length}</span></div>
                    <div className="pane-header-right">
                      <input className="search-input" placeholder="Search…" value={jobSearch} onChange={e => setJobSearch(e.target.value)} />
                      <button className="btn-primary" onClick={() => { setShowJobForm(!showJobForm); setEditJobId(null); setJobForm(emptyJob); }}>
                        {showJobForm ? "✕ Close" : "+ Post Job"}
                      </button>
                    </div>
                  </div>
                  {showJobForm && (
                    <div className="form-card">
                      <form onSubmit={handleJobSubmit} noValidate>
                        <div className="form-grid">
                          <div className="form-field"><label className="form-label">Job Title</label><input className="form-input" value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} /></div>
                          <div className="form-field"><label className="form-label">Company</label>
                            <select className="form-input" value={jobForm.company_id} onChange={e => setJobForm({ ...jobForm, company_id: e.target.value })}>
                              <option value="">— Select —</option>
                              {companies.map(c => <option key={c.company_id} value={c.company_id}>{c.name}</option>)}
                            </select>
                          </div>
                          <div className="form-field"><label className="form-label">Location</label><input className="form-input" value={jobForm.location} onChange={e => setJobForm({ ...jobForm, location: e.target.value })} /></div>
                          <div className="form-field"><label className="form-label">Salary</label><input className="form-input" value={jobForm.salary} onChange={e => setJobForm({ ...jobForm, salary: e.target.value })} /></div>
                          <div className="form-field"><label className="form-label">Min Marks</label><input className="form-input" type="number" value={jobForm.min_marks} onChange={e => setJobForm({ ...jobForm, min_marks: e.target.value })} /></div>
                          <div className="form-field"><label className="form-label">Deadline</label><input className="form-input" type="date" value={jobForm.deadline} onChange={e => setJobForm({ ...jobForm, deadline: e.target.value })} /></div>
                          <div className="form-field form-full"><label className="form-label">Description</label><textarea className="form-input form-textarea" rows={3} value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} /></div>
                        </div>
                        <div className="form-actions">
                          <button type="button" className="btn-ghost" onClick={() => setShowJobForm(false)}>Cancel</button>
                          <button type="submit" className="btn-primary" disabled={jobLoading}>{jobLoading ? "Saving…" : editJobId ? "Update" : "Post Job"}</button>
                        </div>
                      </form>
                    </div>
                  )}
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>#</th><th>Title</th><th>Company</th><th>Location</th><th>Salary</th><th>Deadline</th><th>Actions</th></tr></thead>
                      <tbody>
                        {filteredJobs.map((j, i) => (
                          <tr key={j.job_id}>
                            <td className="td-num">{i + 1}</td>
                            <td><span className="td-name">{j.title}</span></td>
                            <td>{j.company_name}</td>
                            <td className="td-muted">{j.location}</td>
                            <td><span className="tag tag-salary">{j.salary}</span></td>
                            <td className="td-muted">{new Date(j.deadline).toLocaleDateString("en-IN")}</td>
                            <td className="td-actions">
                              <button className="btn-edit" onClick={() => { setEditJobId(j.job_id); setJobForm({ title: j.title, company_id: j.company_id||"", description: j.description||"", location: j.location, salary: j.salary, min_marks: j.min_marks, deadline: j.deadline?.slice(0,10)||"" }); setShowJobForm(true); }}>Edit</button>
                              <button className="btn-del" onClick={() => deleteJob(j.job_id)}>Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ══ JOB VERIFY ══ */}
              {activeTab === "verify" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block"><h2 className="pane-title">Verify Jobs</h2><span className={`pane-count ${pendingJobs.length > 0 ? "count-alert" : ""}`}>{filteredPending.length}</span></div>
                  </div>
                  {pendingCompanyFilters.length > 0 && (
                    <div className="filter-chips">
                      <button className={`chip ${verifyCompanyFilter === "" ? "chip-active" : ""}`} onClick={() => setVerifyCompanyFilter("")}>All <span className="chip-num">{pendingJobs.length}</span></button>
                      {pendingCompanyFilters.map(c => (
                        <button key={c.id} className={`chip ${verifyCompanyFilter === String(c.id) ? "chip-active" : ""}`} onClick={() => setVerifyCompanyFilter(String(c.id))}>
                          {c.name} <span className="chip-num">{pendingJobs.filter(j => String(j.company_id) === String(c.id)).length}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {filteredPending.length === 0 ? (
                    <div className="empty-pane empty-verify"><div className="verify-done-icon">✓</div><span>all jobs are verified</span></div>
                  ) : (
                    <div className="verify-grid">
                      {filteredPending.map(j => (
                        <div className="verify-card" key={j.job_id}>
                          <div className="vc-header">
                            <div><div className="vc-title">{j.title}</div><div className="vc-company">{j.company_name}</div></div>
                            <span className="vc-badge">Pending</span>
                          </div>
                          <div className="vc-meta">
                            <span>📍 {j.location}</span><span>💰 {j.salary}</span>
                            <span>📊 Min {j.min_marks}%</span>
                            <span>📅 {new Date(j.deadline).toLocaleDateString("en-IN")}</span>
                          </div>
                          {j.description && <p className="vc-desc">{j.description}</p>}
                          <div className="vc-actions">
                            <button className="btn-verify" onClick={() => verifyJob(j.job_id)}>✓ Verify &amp; Publish</button>
                            <button className="btn-reject" onClick={() => rejectJob(j.job_id)}>✕ Reject</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ══ SHORTLISTED ══ */}
              {activeTab === "shortlisted" && (
                <div className="tab-pane">
                  <div className="pane-header"><div className="pane-title-block"><h2 className="pane-title">Shortlisted Students</h2><span className="pane-count">{shortlisted.length}</span></div></div>
                  {shortlisted.length === 0 ? <div className="empty-pane"><span>No students shortlisted</span></div> : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead><tr><th>#</th><th>Student</th><th>Email</th><th>Branch</th><th>Job</th><th>Company</th><th>Date</th><th>Action</th></tr></thead>
                        <tbody>
                          {shortlisted.map((sh, i) => (
                            <tr key={sh.id}>
                              <td className="td-num">{i + 1}</td>
                              <td><span className="td-name">{sh.sname}</span></td>
                              <td className="td-muted">{sh.email}</td>
                              <td><span className="tag tag-branch">{sh.branch}</span></td>
                              <td>{sh.job_title}</td>
                              <td className="td-muted">{sh.company_name}</td>
                              <td className="td-muted">{new Date(sh.shortlisted_at).toLocaleDateString("en-IN")}</td>
                              <td><button className="btn-del" onClick={() => removeShortlist(sh.id)}>Remove</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ══ FINAL SELECTIONS (company-wise) ══ */}
              {activeTab === "selections" && (
                <div className="tab-pane">
                  <div className="pane-header">
                    <div className="pane-title-block"><h2 className="pane-title">Final Selections (Company-wise)</h2><span className="pane-count">{selections.length}</span></div>
                  </div>
                  {selections.length === 0 ? (
                    <div className="empty-pane"><span>No final selection has been made yet.</span><p>The companies will select the students after the interviews.</p></div>
                  ) : (
                    Object.entries(selectionsByCompany).map(([companyName, data]) => (
                      <div key={companyName} className="selection-company-block">
                        <div className="sel-company-header">
                          <span className="sel-company-icon">🏢</span>
                          <h3>{companyName}</h3>
                          <span className="sel-company-count">{data.students.length} selected</span>
                        </div>
                        <div className="table-wrap">
                          <table className="data-table">
                            <thead><tr><th>#</th><th>Student</th><th>Email</th><th>Branch</th><th>Job</th><th>Salary</th><th>Selected On</th></tr></thead>
                            <tbody>
                              {data.students.map((s, i) => (
                                <tr key={s.id}>
                                  <td className="td-num">{i + 1}</td>
                                  <td><span className="td-name">{s.sname}</span></td>
                                  <td className="td-muted">{s.email}</td>
                                  <td><span className="tag tag-branch">{s.branch}</span></td>
                                  <td>{s.job_title}</td>
                                  <td><span className="tag tag-salary">{s.salary}</span></td>
                                  <td className="td-muted">{new Date(s.selected_at).toLocaleDateString("en-IN")}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ══ REPORT ══ */}
              {activeTab === "report" && (() => {
                const reportRate = students.length
                  ? ((selections.length / students.length) * 100).toFixed(1) : "0.0";

                const branchMap = {};
                students.forEach(s => {
                  if (!branchMap[s.branch]) branchMap[s.branch] = { total: 0, shortlisted: 0, selected: 0 };
                  branchMap[s.branch].total++;
                });
                shortlisted.forEach(sh => { if (branchMap[sh.branch]) branchMap[sh.branch].shortlisted++; });
                selections.forEach(sel => { if (branchMap[sel.branch]) branchMap[sel.branch].selected++; });

                const companyMap = {};
                companies.forEach(c => { companyMap[c.name] = { jobs: 0, shortlisted: 0, selected: 0 }; });
                jobs.forEach(j => { if (companyMap[j.company_name]) companyMap[j.company_name].jobs++; });
                shortlisted.forEach(sh => { if (companyMap[sh.company_name]) companyMap[sh.company_name].shortlisted++; });
                selections.forEach(sel => { if (companyMap[sel.company_name]) companyMap[sel.company_name].selected++; });

                return (
                  <div className="tab-pane" id="report-area">
                    <div className="pane-header">
                      <div className="pane-title-block">
                        <h2 className="pane-title">Placement Report</h2>
                        <span className="pane-count">Full Overview</span>
                      </div>
                      <button className="btn-primary" onClick={() => window.print()}>🖨️ Print / PDF</button>
                    </div>

                    {/* 1. SUMMARY */}
                    <div className="report-section">
                      <div className="report-section-title">📈 Summary Statistics</div>
                      <div className="report-stats-grid">
                        {[
                          { label: "Total Students",   val: students.length,    cls: "rs-purple" },
                          { label: "Total Companies",  val: companies.length,   cls: "rs-blue"   },
                          { label: "Jobs Posted",      val: jobs.length,        cls: "rs-amber"  },
                          { label: "Shortlisted",      val: shortlisted.length, cls: "rs-pink"   },
                          { label: "Finally Selected", val: selections.length,  cls: "rs-green"  },
                          { label: "Placement Rate",   val: `${reportRate}%`,   cls: "rs-teal"   },
                        ].map((s, i) => (
                          <div key={i} className={`report-stat-card ${s.cls}`}>
                            <div className="rsc-val">{s.val}</div>
                            <div className="rsc-label">{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2. BRANCH WISE */}
                    <div className="report-section">
                      <div className="report-section-title">🎓 Branch-wise Placement</div>
                      <div className="report-table-wrap">
                        <table className="report-table">
                          <thead>
                            <tr><th>#</th><th>Branch</th><th>Total</th><th>Shortlisted</th><th>Selected</th><th>Rate</th></tr>
                          </thead>
                          <tbody>
                            {Object.entries(branchMap).sort((a,b) => b[1].total - a[1].total).map(([branch, d], i) => {
                              const rate = d.total > 0 ? ((d.selected / d.total) * 100).toFixed(1) : 0;
                              return (
                                <tr key={branch}>
                                  <td className="td-num">{i + 1}</td>
                                  <td><strong>{branch}</strong></td>
                                  <td>{d.total}</td>
                                  <td>{d.shortlisted}</td>
                                  <td>{d.selected}</td>
                                  <td><span style={{ color: rate >= 50 ? "#34d399" : rate >= 20 ? "#fbbf24" : "#f87171", fontWeight: 600 }}>{rate}%</span></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 3. COMPANY WISE */}
                    <div className="report-section">
                      <div className="report-section-title">🏢 Company-wise Placement</div>
                      <div className="report-table-wrap">
                        <table className="report-table">
                          <thead>
                            <tr><th>#</th><th>Company</th><th>Jobs Posted</th><th>Shortlisted</th><th>Selected</th></tr>
                          </thead>
                          <tbody>
                            {Object.entries(companyMap).map(([name, d], i) => (
                              <tr key={name}>
                                <td className="td-num">{i + 1}</td>
                                <td><strong>{name}</strong></td>
                                <td>{d.jobs}</td>
                                <td>{d.shortlisted}</td>
                                <td><span style={{ color: "#34d399", fontWeight: 600 }}>{d.selected}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 4. ALL SHORTLISTED */}
                    <div className="report-section">
                      <div className="report-section-title">⭐ All Shortlisted Students ({shortlisted.length})</div>
                      <div className="report-table-wrap">
                        <table className="report-table">
                          <thead>
                            <tr><th>#</th><th>Student</th><th>Email</th><th>Branch</th><th>Job</th><th>Company</th><th>Date</th></tr>
                          </thead>
                          <tbody>
                            {shortlisted.length === 0
                              ? <tr><td colSpan={7} style={{ textAlign:"center", color:"#888", padding:20 }}>No data</td></tr>
                              : shortlisted.map((sh, i) => (
                                <tr key={sh.id}>
                                  <td className="td-num">{i + 1}</td>
                                  <td><strong>{sh.sname}</strong></td>
                                  <td>{sh.email}</td>
                                  <td>{sh.branch}</td>
                                  <td>{sh.job_title}</td>
                                  <td>{sh.company_name}</td>
                                  <td>{new Date(sh.shortlisted_at).toLocaleDateString("en-IN")}</td>
                                </tr>
                              ))
                            }
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 5. ALL SELECTED */}
                    <div className="report-section">
                      <div className="report-section-title">🏆 All Finally Selected Students ({selections.length})</div>
                      <div className="report-table-wrap">
                        <table className="report-table">
                          <thead>
                            <tr><th>#</th><th>Student</th><th>Email</th><th>Branch</th><th>Job</th><th>Company</th><th>Salary</th><th>Selected On</th></tr>
                          </thead>
                          <tbody>
                            {selections.length === 0
                              ? <tr><td colSpan={8} style={{ textAlign:"center", color:"#888", padding:20 }}>No data</td></tr>
                              : selections.map((s, i) => (
                                <tr key={s.id}>
                                  <td className="td-num">{i + 1}</td>
                                  <td><strong>{s.sname}</strong></td>
                                  <td>{s.email}</td>
                                  <td>{s.branch}</td>
                                  <td>{s.job_title}</td>
                                  <td>{s.company_name}</td>
                                  <td>{s.salary}</td>
                                  <td>{new Date(s.selected_at).toLocaleDateString("en-IN")}</td>
                                </tr>
                              ))
                            }
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                );
              })()}

            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
