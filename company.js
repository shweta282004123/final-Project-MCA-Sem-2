const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");

const router = express.Router();

// ── AUTH ──────────────────────────────────────────────────────

router.post("/register", async (req, res) => {
  try {
    const { cname, nrname, email, industry, password } = req.body;
    if (!cname || !nrname || !email || !password)
      return res.status(400).json({ message: "Missing fields" });

    const [existing] = await pool.execute("SELECT * FROM companies WHERE email=?", [email]);
    if (existing.length > 0)
      return res.status(409).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    await pool.execute(
      "INSERT INTO companies (cname, nrname, email, industry, password) VALUES (?, ?, ?, ?, ?)",
      [cname, nrname, email, industry, hash]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    console.error("❌ COMPANY REGISTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.execute("SELECT * FROM companies WHERE email=?", [email]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Company not found" });

    const match = await bcrypt.compare(password, rows[0].password);
    if (!match)
      return res.status(401).json({ message: "Wrong password" });

    res.json({ company: { id: rows[0].id, cname: rows[0].cname, email: rows[0].email } });
  } catch (err) {
    console.error("❌ COMPANY LOGIN ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ── LITERAL ROUTES (/:id se pehle) ───────────────────────────

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id AS company_id, cname AS name, nrname AS hr_name,
              email, industry AS industry_type, min_marks, deadline, status
       FROM companies`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// ✅ PENDING VERIFY
router.get("/pending-verify", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM companies WHERE status = 'pending' ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

router.post("/add", async (req, res) => {
  try {
    const { name, hr_name, email, industry_type, min_marks, deadline } = req.body;
    await pool.execute(
      "INSERT INTO companies (cname, nrname, email, industry, min_marks, deadline) VALUES (?,?,?,?,?,?)",
      [name, hr_name, email, industry_type, min_marks, deadline]
    );
    res.status(201).json({ message: "Company added" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/update/:id", async (req, res) => {
  try {
    const { name, hr_name, email, industry_type, min_marks, deadline } = req.body;
    await pool.execute(
      "UPDATE companies SET cname=?, nrname=?, email=?, industry=?, min_marks=?, deadline=? WHERE id=?",
      [name, hr_name, email, industry_type, min_marks, deadline, req.params.id]
    );
    res.json({ message: "Company updated" });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
});

router.delete("/delete/:id", async (req, res) => {
  try {
    await pool.execute("DELETE FROM companies WHERE id=?", [req.params.id]);
    res.json({ message: "Company deleted" });
  } catch {
    res.status(500).json({ message: "Delete failed" });
  }
});

router.get("/profile/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM companies WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Company not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Error", error: err.message });
  }
});

router.put("/profile/:id", async (req, res) => {
  try {
    const { size, founded, website, linkedin, description, designation, phone, city, state, gst, cin, pan } = req.body;
    await pool.execute(
      "UPDATE companies SET size=?, founded=?, website=?, linkedin=?, description=?, designation=?, phone=?, city=?, state=?, gst=?, cin=?, pan=? WHERE id=?",
      [size, founded, website, linkedin, description, designation, phone, city, state, gst, cin, pan, req.params.id]
    );
    res.json({ message: "Profile updated" });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err.message });
  }
});

router.put("/profile/:id/verify", async (req, res) => {
  try {
    await pool.execute("UPDATE companies SET status='pending' WHERE id=?", [req.params.id]);
    res.json({ message: "Sent for verification" });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err.message });
  }
});

// ── DYNAMIC :id ROUTES ────────────────────────────────────────

// ✅ ADMIN VERIFY
router.put("/:id/admin-verify", async (req, res) => {
  try {
    await pool.execute("UPDATE companies SET status='verified' WHERE id=?", [req.params.id]);
    res.json({ message: "Company verified" });
  } catch (err) {
    res.status(500).json({ message: "Verify failed" });
  }
});

// ✅ ADMIN REJECT
router.put("/:id/admin-reject", async (req, res) => {
  try {
    await pool.execute("UPDATE companies SET status='rejected' WHERE id=?", [req.params.id]);
    res.json({ message: "Company rejected" });
  } catch (err) {
    res.status(500).json({ message: "Reject failed" });
  }
});

router.get("/:id/jobs", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM jobs WHERE company_id=?", [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Error", error: err.message });
  }
});
router.get("/:id/shortlisted", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
             sh.id,
             sh.student_id,
             sh.job_id,
             sh.shortlisted_at,
             s.sname,
             s.email,
             s.branch,
             j.title AS job_title
      FROM shortlisted sh
      LEFT JOIN students s ON sh.student_id = s.id
      LEFT JOIN jobs j ON sh.job_id = j.id
      WHERE j.company_id = ?
    `, [req.params.id]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Error", error: err.message });
  }
});

// ❌ PEHLE (created_at column nahi hoga table mein)
router.get("/pending-verify", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM companies WHERE status = 'pending' ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});

// ✅ FIX (created_at hata do, ya id se sort karo)
router.get("/pending-verify", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM companies WHERE status = 'pending' ORDER BY id DESC"
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ PENDING VERIFY ERROR:", err); // error dekho terminal mein
    res.status(500).json({ message: "DB Error", error: err.message });
  }
});

// ✅ Error message bhi bhejo aur created_at hata do
router.get("/pending-verify", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM companies WHERE status = 'pending' ORDER BY id DESC"
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ PENDING VERIFY ERROR:", err.message); // terminal pe dekho
    res.status(500).json({ message: "DB Error", error: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id AS company_id, cname AS name, nrname AS hr_name,
              email, industry AS industry_type, min_marks, deadline, status
       FROM companies
       WHERE status = 'verified'`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});


module.exports = router;