const express = require("express");
const pool    = require("../db");

const router = express.Router();

// GET all verified jobs (students see these)
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT j.id AS job_id, j.*, c.cname AS company_name
       FROM jobs j JOIN companies c ON j.company_id = c.id
       WHERE j.is_verified = 1
       ORDER BY j.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// GET all jobs (admin — verified + unverified)
router.get("/all", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT j.id AS job_id, j.*, c.cname AS company_name
       FROM jobs j JOIN companies c ON j.company_id = c.id
       ORDER BY j.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// GET pending jobs (admin verify tab)
router.get("/pending", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT j.id AS job_id, j.*, c.cname AS company_name, c.id AS company_id
       FROM jobs j JOIN companies c ON j.company_id = c.id
       WHERE j.is_verified = 0
       ORDER BY j.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// GET single job
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT j.*, c.cname AS company_name
       FROM jobs j JOIN companies c ON j.company_id = c.id
       WHERE j.id=?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: "Not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// POST add job (company — starts unverified)
router.post("/add", async (req, res) => {
  try {
    const { company_id, title, department, type, location, salary, min_marks, deadline, description } = req.body;
    if (!title || !company_id || !location || !deadline)
      return res.status(400).json({ message: "title, company_id, location, deadline required" });

    await pool.execute(
      `INSERT INTO jobs (company_id, title, department, type, location, salary, min_marks, deadline, description, is_verified)
       VALUES (?,?,?,?,?,?,?,?,?,0)`,
      [company_id, title, department || "Engineering", type || "Full Time", location, salary, min_marks, deadline, description]
    );
    res.status(201).json({ message: "Job submitted — awaiting admin approval" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// PUT update job (resets to unverified)
router.put("/update/:id", async (req, res) => {
  try {
    const { title, department, type, location, salary, min_marks, deadline, description } = req.body;
    await pool.execute(
      `UPDATE jobs
       SET title=?, department=?, type=?, location=?, salary=?,
           min_marks=?, deadline=?, description=?, is_verified=0
       WHERE id=?`,
      [title, department, type, location, salary, min_marks, deadline, description, req.params.id]
    );
    res.json({ message: "Job updated — re-submitted for approval" });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
});

// PUT verify job (admin)
router.put("/verify/:id", async (req, res) => {
  try {
    await pool.execute("UPDATE jobs SET is_verified=1 WHERE id=?", [req.params.id]);
    res.json({ message: "Job verified and published" });
  } catch (err) {
    res.status(500).json({ message: "Verify failed" });
  }
});

// DELETE job
router.delete("/delete/:id", async (req, res) => {
  try {
    await pool.execute("DELETE FROM jobs WHERE id=?", [req.params.id]);
    res.json({ message: "Job deleted" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
});



module.exports = router;