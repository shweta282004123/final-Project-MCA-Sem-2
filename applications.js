const express  = require("express");
const multer   = require("multer");
const path     = require("path");
const pool     = require("../db");

const router = express.Router();

// ── Multer setup ─────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename:    (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `resume-${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    file.mimetype === "application/pdf"
      ? cb(null, true)
      : cb(new Error("Only PDF allowed"));
  },
});

// ── POST /applications/apply ──────────────────────────────────
router.post("/apply", upload.single("resume"), async (req, res) => {
  try {
    const {
      student_id, job_id,
      phone, gender, address,
      marks_10, board_10,
      marks_12, stream_12,
      grad_marks, certifications,
      skills, experience, cover_note,
    } = req.body;

    if (!student_id || !job_id)
      return res.status(400).json({ message: "student_id aur job_id required hain" });

    if (!req.file)
      return res.status(400).json({ message: "Resume PDF upload karo" });

    const [existing] = await pool.execute(
      "SELECT id FROM applications WHERE student_id=? AND job_id=?",
      [student_id, job_id]
    );
    if (existing.length > 0)
      return res.status(409).json({ message: "Aapne is job ke liye pehle se apply kar diya hai" });

    const resume_path = `uploads/${req.file.filename}`;

    await pool.execute(
      `INSERT INTO applications
         (student_id, job_id, resume_path, status,
          phone, gender, address,
          marks_10, board_10, marks_12, stream_12,
          grad_marks, certifications, skills, experience, cover_note)
       VALUES (?,?,?,'Applied', ?,?,?, ?,?,?,?, ?,?,?,?,?)`,
      [
        student_id, job_id, resume_path,
        phone || null, gender || null, address || null,
        marks_10 || null, board_10 || null,
        marks_12 || null, stream_12 || null,
        grad_marks || null, certifications || null,
        skills || null, experience || null, cover_note || null,
      ]
    );

    res.status(201).json({ message: "Application successfully submit ho gayi!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ── DELETE /applications/withdraw/:id ──────────────────────── 
// ⚠️ ye pehle hona chahiye /:studentId se
router.delete("/withdraw/:id", async (req, res) => {
  try {
    await pool.execute(
      "DELETE FROM applications WHERE id=? AND status='Applied'",
      [req.params.id]
    );
    res.json({ message: "Application withdrawn" });
  } catch (err) {
    res.status(500).json({ message: "Withdraw failed" });
  }
});

// ── GET /applications/job/:job_id ─────────────────────────────
// ⚠️ ye bhi pehle hona chahiye /:studentId se
router.get("/job/:job_id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
        a.id,
        a.student_id,
        a.job_id,
        a.resume_path,
        a.status,
        a.applied_at,
        a.phone,
        a.gender,
        a.address,
        a.marks_10,
        a.board_10,
        a.marks_12,
        a.stream_12,
        a.grad_marks,
        a.certifications,
        a.skills,
        a.experience,
        a.cover_note,
        s.sname,
        s.email,
        s.branch,
        j.title AS job_title
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN jobs     j ON a.job_id     = j.id
       WHERE a.job_id = ?
       ORDER BY a.applied_at DESC`,
      [req.params.job_id]
    );
    res.json(rows);
  } catch (err) {
    console.error("APPLICATIONS ERROR:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── GET /applications/:studentId ──────────────────────────────
// ⚠️ ye hamesha LAST mein hona chahiye
router.get("/:studentId", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.*, j.title, j.salary, c.cname AS company_name
       FROM applications a
       JOIN jobs j      ON a.job_id     = j.id
       JOIN companies c ON j.company_id = c.id
       WHERE a.student_id = ?
       ORDER BY a.applied_at DESC`,
      [req.params.studentId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

module.exports = router;