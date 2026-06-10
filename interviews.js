const express  = require("express");
const router   = express.Router();
const db       = require("../db");
const sendMail = require("../utils/mailer");

// GET — student ke interviews
router.get("/student/:student_id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT iv.*, j.title AS job_title, c.cname AS company_name
       FROM interviews iv
       JOIN jobs      j ON iv.job_id     = j.id
       JOIN companies c ON iv.company_id = c.id
       WHERE iv.student_id = ?
       ORDER BY iv.interview_date DESC`,
      [req.params.student_id]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET — company ke interviews
router.get("/company/:company_id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT iv.*,
              s.sname, s.email, s.branch, s.phone,
              j.title AS job_title
       FROM interviews iv
       JOIN students s ON iv.student_id = s.id
       JOIN jobs     j ON iv.job_id     = j.id
       WHERE iv.company_id = ?
       ORDER BY iv.interview_date ASC, iv.interview_time ASC`,
      [req.params.company_id]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// POST — interview schedule karo
router.post("/schedule", async (req, res) => {
  console.log("🔥 /schedule hit at", new Date().toISOString()); // debug log

  const {
    student_id, job_id, company_id,
    interview_date, interview_time,
    mode, venue, notes
  } = req.body;

  // ✅ Validation
  if (!student_id || !job_id || !company_id || !interview_date || !interview_time) {
    return res.status(400).json({ message: "All required field fill up" });
  }

  try {
    // ✅ Already scheduled check — same student + job ke liye dobara schedule na ho
    const [[existing]] = await db.query(
      "SELECT id FROM interviews WHERE student_id = ? AND job_id = ? AND status = 'Scheduled'",
      [student_id, job_id]
    );
    if (existing) {
      return res.status(400).json({ message: "this student interview already scheduled" });
    }

    // Interview insert
    await db.query(
      `INSERT INTO interviews
         (student_id, job_id, company_id, interview_date, interview_time, mode, venue, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled')`,
      [
        student_id, job_id, company_id,
        interview_date, interview_time,
        mode || "Online",
        venue || null,
        notes || null
      ]
    );

    // Application status update
    await db.query(
      "UPDATE applications SET status = 'Interview Scheduled' WHERE student_id = ? AND job_id = ?",
      [student_id, job_id]
    );

    // Mail ke liye details fetch
    const [[student]] = await db.query(
      "SELECT * FROM students WHERE id = ?",
      [student_id]
    );
    const [[job]] = await db.query(
      `SELECT j.*, c.cname AS company_name
       FROM jobs j
       JOIN companies c ON j.company_id = c.id
       WHERE j.id = ?`,
      [job_id]
    );

    // Date format
    const dateFormatted = new Date(interview_date).toLocaleDateString("en-IN", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });

    // ✅ SIRF EK MAIL — interview details
    await sendMail(
      student.email,
      `📅 Interview Scheduled — ${job.title} at ${job.company_name}`,
      `Dear ${student.sname},\n\n your interview have been sheduled!\n\n` +
      `📋 Details:\n` +
      `  Position : ${job.title}\n` +
      `  Company  : ${job.company_name}\n` +
      `  Date     : ${dateFormatted}\n` +
      `  Time     : ${interview_time}\n` +
      `  Mode     : ${mode || "Online"}\n` +
      (venue ? `  Venue    : ${venue}\n` : "") +
      (notes ? `\n📝 Note: ${notes}\n` : "") +
      `\nBest of luck!\nPlacement Cell`
    );

    res.json({ message: "Interview scheduled and Notify to candidate ✉" });

  } catch (e) {
    console.error("Interview schedule error:", e);
    res.status(500).json({ message: e.message });
  }
});

// PUT — interview status update (Done / Cancelled)
router.put("/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["Scheduled", "Done", "Cancelled"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  try {
    await db.query(
      "UPDATE interviews SET status = ? WHERE id = ?",
      [status, req.params.id]
    );
    res.json({ message: "Status updated" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE — interview cancel
router.delete("/:id", async (req, res) => {
  try {
    const [[iv]] = await db.query(
      "SELECT * FROM interviews WHERE id = ?",
      [req.params.id]
    );
    if (!iv) return res.status(404).json({ message: "Interview not Found" });

    await db.query(
      "UPDATE interviews SET status = 'Cancelled' WHERE id = ?",
      [req.params.id]
    );

    // Application status wapas Shortlisted karo
    await db.query(
      "UPDATE applications SET status = 'Shortlisted' WHERE student_id = ? AND job_id = ?",
      [iv.student_id, iv.job_id]
    );

    res.json({ message: "Interview cancelled" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;