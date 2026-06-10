const express  = require("express");
const router   = express.Router();
const db       = require("../db");
const sendMail = require("../utils/mailer");

// POST — student select karo
router.post("/select", async (req, res) => {
  const { student_id, job_id, company_id } = req.body;

  // ✅ Validation
  if (!student_id || !job_id || !company_id) {
    return res.status(400).json({ message: "student_id, job_id, company_id required hai" });
  }

  try {
    // ✅ Already selected check
    const [[existing]] = await db.query(
      "SELECT id FROM selections WHERE student_id = ? AND job_id = ?",
      [student_id, job_id]
    );
    if (existing) {
      return res.status(400).json({ message: "Student already selected hai" });
    }

    // Selections table insert
    await db.query(
      "INSERT INTO selections (student_id, job_id, company_id) VALUES (?, ?, ?)",
      [student_id, job_id, company_id]
    );

    // Application status update
    await db.query(
      "UPDATE applications SET status = 'Selected' WHERE student_id = ? AND job_id = ?",
      [student_id, job_id]
    );

    // Interview status Done mark karo
    await db.query(
      "UPDATE interviews SET status = 'Done' WHERE student_id = ? AND job_id = ? AND status = 'Scheduled'",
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

    // ✅ SIRF EK MAIL — offer letter
await sendMail(
  student.email,
  `🏆 Selected — ${job.title} at ${job.company_name}`,
  `Congratulations! 🎉

We are pleased to inform you that you have been selected for the position of "${job.title}" at ${job.company_name}.

Our team will contact you soon regarding the joining formalities and further process.

We wish you great success in your career ahead.

Best Regards,
Placement Cell`
);

    res.json({ message: "Student selected and offer mail will be send 🎉" });

  } catch (e) {
    console.error("Selection error:", e);
    res.status(500).json({ message: e.message });
  }
});

// GET — company ki selections
router.get("/company/:company_id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT sel.*, s.sname, s.email, s.branch,
              j.title AS job_title
       FROM selections sel
       JOIN students s ON sel.student_id = s.id
       JOIN jobs     j ON sel.job_id     = j.id
       WHERE sel.company_id = ?
       ORDER BY sel.created_at DESC`,
      [req.params.company_id]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});


// GET — Admin ke liye saari selections
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        sel.id,
        sel.student_id,
        sel.job_id,
        sel.company_id,
        sel.created_at AS selected_at,
        s.sname,
        s.email,
        s.branch,
        j.title  AS job_title,
        j.salary,
        j.location,
        c.cname  AS company_name
      FROM selections sel
      JOIN students  s ON sel.student_id = s.id
      JOIN jobs      j ON sel.job_id     = j.id
      JOIN companies c ON sel.company_id = c.id
      ORDER BY sel.created_at DESC
    `);
    res.json(rows);
  } catch (e) {
    console.error("GET /selections error:", e);
    res.status(500).json({ message: e.message });
  }
});

// GET — Student ki apni selections
router.get("/student/:id", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        sel.id,
        sel.created_at AS selected_at,
        j.title  AS job_title,
        j.salary,
        j.location,
        c.cname  AS company_name
      FROM selections sel
      JOIN jobs      j ON sel.job_id     = j.id
      JOIN companies c ON sel.company_id = c.id
      WHERE sel.student_id = ?
      ORDER BY sel.created_at DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (e) {
    console.error("GET /selections/student error:", e);
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;

