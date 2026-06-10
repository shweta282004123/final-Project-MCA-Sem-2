const express  = require("express");
const pool     = require("../db");
const sendMail = require("../utils/mailer");

const router = express.Router();


// ─────────────────────────────────────────────
// ✅ GET all shortlisted (ADMIN)
// ─────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        sh.id,
        sh.shortlisted_at,
        s.sname,
        s.email,
        s.branch,
        j.title AS job_title,
        c.cname AS company_name
      FROM shortlisted sh
      LEFT JOIN students s ON sh.student_id = s.id
      LEFT JOIN jobs j ON sh.job_id = j.id
      LEFT JOIN companies c ON j.company_id = c.id
      ORDER BY sh.shortlisted_at DESC`
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "DB Error" });
  }
});


// ─────────────────────────────────────────────
// ✅ GET shortlisted for ONE student
// ─────────────────────────────────────────────
router.get("/student/:student_id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        sh.id,
        sh.shortlisted_at,
        j.title AS title,
        j.location,
        j.salary,
        c.cname AS company_name
      FROM shortlisted sh
      LEFT JOIN jobs j ON sh.job_id = j.id
      LEFT JOIN companies c ON j.company_id = c.id
      WHERE sh.student_id = ?
      ORDER BY sh.shortlisted_at DESC`,
      [req.params.student_id]
    );

    console.log("SHORTLISTED DATA:", rows); // debug

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "DB Error" });
  }
});


// ─────────────────────────────────────────────
// ✅ POST shortlist student (COMPANY)
// ─────────────────────────────────────────────
router.post("/", async (req, res) => {
  const { student_id, job_id } = req.body;

  if (!student_id || !job_id) {
    return res.status(400).json({ message: "student_id and job_id required" });
  }

  try {
    // insert shortlist
    await pool.execute(
      "INSERT IGNORE INTO shortlisted (student_id, job_id) VALUES (?, ?)",
      [student_id, job_id]
    );

    // update application status
    await pool.execute(
      "UPDATE applications SET status='Shortlisted' WHERE student_id=? AND job_id=?",
      [student_id, job_id]
    );

    // get student
    const [[student]] = await pool.execute(
      "SELECT * FROM students WHERE id=?",
      [student_id]
    );

    // get job + company
    const [[job]] = await pool.execute(
      `SELECT j.*, c.cname AS company_name
       FROM jobs j
       JOIN companies c ON j.company_id = c.id
       WHERE j.id=?`,
      [job_id]
    );

    // send mail to student
    await sendMail(
      student.email,
      `🎉 Shortlisted for ${job.title} at ${job.company_name}`,
      `Dear ${student.sname},

Congratulations! You have been shortlisted for the position of "${job.title}" at ${job.company_name}.

The company will contact you soon.

Best of luck!
Placement Cell`
    );

    // send mail to admin
    const adminEmail = process.env.ADMIN_EMAIL || "admin@college.com";

    await sendMail(
      adminEmail,
      `Shortlist Update — ${job.company_name}`,
      `Student shortlisted:

Name   : ${student.sname}
Branch : ${student.branch}
Email  : ${student.email}

Job    : ${job.title}
Company: ${job.company_name}
Date   : ${new Date().toLocaleDateString("en-IN")}`
    );

    res.json({ message: "Student shortlisted ✅" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// ─────────────────────────────────────────────
// ✅ DELETE remove shortlist (ADMIN)
// ─────────────────────────────────────────────
router.delete("/remove/:id", async (req, res) => {
  try {
    await pool.execute(
      "DELETE FROM shortlisted WHERE id=?",
      [req.params.id]
    );

    res.json({ message: "Removed from shortlist" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete failed" });
  }
});


router.post("/", async (req, res) => {
  const { student_id, job_id } = req.body;

  if (!student_id || !job_id) {
    return res.status(400).json({ message: "student_id and job_id required" });
  }

  try {
    // 1. Insert shortlist
    await pool.execute(
      "INSERT IGNORE INTO shortlisted (student_id, job_id) VALUES (?, ?)",
      [student_id, job_id]
    );

    // 2. Update application status
    await pool.execute(
      "UPDATE applications SET status='Shortlisted' WHERE student_id=? AND job_id=?",
      [student_id, job_id]
    );

    // 3. Get student
    const [studentRows] = await pool.execute(
      "SELECT * FROM students WHERE id=?",
      [student_id]
    );

    // 4. Get job
    const [jobRows] = await pool.execute(
      `SELECT j.*, c.cname AS company_name
       FROM jobs j
       JOIN companies c ON j.company_id = c.id
       WHERE j.id=?`,
      [job_id]
    );

    const student = studentRows[0];
    const job     = jobRows[0];

    // ❗ SAFETY CHECK
    if (!student || !job) {
      console.log("Missing student/job");
      return res.json({ message: "Shortlisted (no mail sent)" });
    }

    // 5. SEND MAIL (safe)
    try {
      await sendMail(
        student.email,
        `🎉 Shortlisted for ${job.title} at ${job.company_name}`,
        `Dear ${student.sname},

You are shortlisted for ${job.title} at ${job.company_name}.`
      );
    } catch (mailErr) {
      console.log("Mail failed:", mailErr.message);
    }

    res.json({ message: "Student shortlisted ✅" });

  } catch (err) {
    console.error("SHORTLIST ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;