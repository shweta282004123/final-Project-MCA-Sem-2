// ApplicationForm.jsx
import React, { useState, useRef } from "react";
import "./Applicationform.css";

const BASE_URL = "http://localhost:7000";

function ApplicationForm({ job, studentId, student, onBack, onSuccess, showToast }) {
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef();

  const [form, setForm] = useState({
    phone:        student?.phone  || "",
    gender:       "",
    address:      student?.address || "",
    marks_10:     "",
    board_10:     "",
    marks_12:     "",
    stream_12:    "",
    grad_marks:   student?.marks  || "",
    certifications: "",
    skills:       "",
    experience:   "",
    cover_note:   "",
  });

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const submitApplication = async () => {
    if (!resumeFile) { showToast("Select Resume PDF❌", "error"); return; }
    if (resumeFile.type !== "application/pdf") { showToast("Only PDFs are allowed. ❌", "error"); return; }
    if (resumeFile.size > 5 * 1024 * 1024) { showToast("The file must be smaller than 5 MB. ❌", "error"); return; }
    if (!form.marks_10 || !form.marks_12 || !form.gender) {
      showToast("Fill in all required fields ❌", "error"); return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("student_id",     studentId);
      fd.append("job_id",         job.job_id);
      fd.append("resume",         resumeFile);
      fd.append("phone",          form.phone);
      fd.append("gender",         form.gender);
      fd.append("address",        form.address);
      fd.append("marks_10",       form.marks_10);
      fd.append("board_10",       form.board_10);
      fd.append("marks_12",       form.marks_12);
      fd.append("stream_12",      form.stream_12);
      fd.append("grad_marks",     form.grad_marks);
      fd.append("certifications", form.certifications);
      fd.append("skills",         form.skills);
      fd.append("experience",     form.experience);
      fd.append("cover_note",     form.cover_note);

      const res  = await fetch(`${BASE_URL}/applications/apply`, { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) { showToast("Application submitted 🎉"); onSuccess(); }
      else          showToast(data.message || "Apply failed ❌", "error");
    } catch { showToast("Server error ❌", "error"); }
    finally   { setLoading(false); }
  };

  return (
    <div className="af-wrap">

      {/* Header */}
      <div className="af-header">
        <button className="af-back" onClick={onBack}>← Back</button>
        <div>
          <h2>Job Application</h2>
          <p>A part from the required fields, the rest are optional.</p>
        </div>
      </div>

      {/* Job Strip */}
      <div className="af-job-strip">
        <div className="af-job-icon">💼</div>
        <div className="af-job-info">
          <h4>{job.title}</h4>
          <p>{job.company_name} · {job.location}</p>
        </div>
        <div className="af-job-tags">
          <span>{job.salary}</span>
          <span>Min {job.min_marks}%</span>
        </div>
      </div>

      {/* Section 1: Personal */}
      <div className="af-card">
        <div className="af-sec-title">👤 Personal Information</div>
        <div className="af-grid">
          <div className="af-fg">
            <label className="af-label">Full Name</label>
            <input className="af-input" value={student?.sname || ""} readOnly />
          </div>
          <div className="af-fg">
            <label className="af-label">Email</label>
            <input className="af-input" value={student?.email || ""} readOnly />
          </div>
          <div className="af-fg">
            <label className="af-label">Phone Number</label>
            <input className="af-input" type="tel" value={form.phone}
              onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210" />
          </div>
          <div className="af-fg">
            <label className="af-label">Gender</label>
            <select className="af-select" value={form.gender} onChange={e => set("gender", e.target.value)}>
              <option value="">Select gender</option>
              <option>Male</option><option>Female</option>
              
            </select>
          </div>
          <div className="af-fg af-full">
            <label className="af-label">Address</label>
            <textarea className="af-textarea" rows={3} value={form.address}
              onChange={e => set("address", e.target.value)} placeholder="Your full address..." />
          </div>
        </div>
      </div>

      {/* Section 2: Academic Marks */}
      <div className="af-card">
        <div className="af-sec-title">🎓 Academic Records</div>
        <div className="af-marks-grid">
          {/* 10th */}
          <div className="af-marks-card">
            <div className="af-marks-head"><span className="af-mi blue">📚</span> 10th Marks</div>
            <div className="af-fg">
              <label className="af-label">Percentage (%)</label>
              <input className="af-input" type="number" min="0" max="100"
                value={form.marks_10} onChange={e => set("marks_10", e.target.value)} placeholder="e.g. 88.5" />
            </div>
            <div className="af-fg" style={{ marginTop: 10 }}>
              {/* <label className="af-label">Board</label>
              <select className="af-select" value={form.board_10} onChange={e => set("board_10", e.target.value)}>
                <option value="">Select board</option>
                <option>CBSE</option><option>ICSE</option>
                <option>State Board</option><option>Other</option>
              </select> */}
            </div>
          </div>
          {/* 12th */}
          <div className="af-marks-card">
            <div className="af-marks-head"><span className="af-mi purple">📖</span> 12th Marks</div>
            <div className="af-fg">
              <label className="af-label">Percentage (%)</label>
              <input className="af-input" type="number" min="0" max="100"
                value={form.marks_12} onChange={e => set("marks_12", e.target.value)} placeholder="e.g. 82.0" />
            </div>
            {/* <div className="af-fg" style={{ marginTop: 10 }}>
              <label className="af-label">Stream</label>
              <select className="af-select" value={form.stream_12} onChange={e => set("stream_12", e.target.value)}>
                <option value="">Select stream</option>
                <option>Science (PCM)</option><option>Science (PCB)</option>
                <option>Commerce</option><option>Arts</option>
              </select>
            </div> */}
          </div>
          {/* Graduation */}
          <div className="af-marks-card">
            <div className="af-marks-head"><span className="af-mi green">🏛</span> Graduation</div>
            <div className="af-fg">
              <label className="af-label">CGPA / Percentage</label>
              <input className="af-input" type="number" step="0.01"
                value={form.grad_marks} onChange={e => set("grad_marks", e.target.value)} placeholder="e.g. 8.4" />
            </div>
            <div className="af-fg" style={{ marginTop: 10 }}>
              <label className="af-label">Branch / Degree</label>
              <input className="af-input" value={student?.branch || ""} readOnly />
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Extra Details */}
      <div className="af-card">
        <div className="af-sec-title">✨ Additional Details</div>
        <div className="af-grid">
          <div className="af-fg af-full">
            <label className="af-label">Certifications <span className="af-opt">optional</span></label>
            <input className="af-input" value={form.certifications}
              onChange={e => set("certifications", e.target.value)}
              placeholder="AWS Cloud Practitioner, Google Data Analytics..." />
          </div>
          <div className="af-fg af-full">
            <label className="af-label">Skills</label>
            <input className="af-input" value={form.skills}
              onChange={e => set("skills", e.target.value)}
              placeholder="React, Node.js, Python, SQL..." />
          </div>
          <div className="af-fg af-full">
            <label className="af-label">Previous Experience <span className="af-opt">optional</span></label>
            <textarea className="af-textarea" rows={3} value={form.experience}
              onChange={e => set("experience", e.target.value)}
              placeholder="6-month internship at XYZ Corp as Backend Developer..." />
          </div>
          <div className="af-fg af-full">
            <label className="af-label">Why this company? <span className="af-opt">optional</span></label>
            <textarea className="af-textarea" rows={2} value={form.cover_note}
              onChange={e => set("cover_note", e.target.value)}
              placeholder="Briefly mention your interest in this role..." />
          </div>
        </div>
      </div>

      {/* Section 4: Resume */}
      <div className="af-card">
        <div className="af-sec-title">📄 Resume Upload</div>
        <div className="af-resume-area" onClick={() => fileInputRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if(f) setResumeFile(f); }}>
          {resumeFile ? (
            <div className="af-resume-selected">
              <span style={{ fontSize: 28 }}>📄</span>
              <div>
                <p className="af-resume-name">{resumeFile.name}</p>
                <p className="af-resume-size">{(resumeFile.size/1024).toFixed(1)} KB</p>
              </div>
              <button className="af-remove" onClick={e => { e.stopPropagation(); setResumeFile(null); }}>✕</button>
            </div>
          ) : (
            <div className="af-resume-placeholder">
              <div className="af-upload-icon">📤</div>
              <p>Drag your resume PDF here, or <strong>Click to select.</strong></p>
              <small>Max 5 MB — Only PDFs are allowed.</small>
            </div>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept=".pdf,application/pdf"
          style={{ display: "none" }} onChange={e => { const f = e.target.files[0]; if(f) setResumeFile(f); }} />
      </div>

      {/* Footer */}
      <div className="af-footer">
        <button className="af-btn-cancel" onClick={onBack}>Cancel</button>
        <button className="af-btn-submit" onClick={submitApplication} disabled={loading}>
          {loading ? "Submitting..." : "Submit Application →"}
        </button>
      </div>
    </div>
  );
}

export default ApplicationForm;