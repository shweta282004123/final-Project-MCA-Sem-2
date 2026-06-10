const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");

const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { sname, email, password, phone, branch, address } = req.body;

    const [existing] = await pool.execute(
      "SELECT * FROM students WHERE email=?",
      [email]
    );

    if (existing.length > 0)
      return res.status(409).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);

    await pool.execute(
      "INSERT INTO students (sname, email, password, phone, branch, address) VALUES (?, ?, ?, ?, ?, ?)",
      [sname, email, hash, phone, branch, address]
    );

    res.status(201).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.execute(
      "SELECT * FROM students WHERE email=?",
      [email]
    );

    if (rows.length === 0)
      return res.status(404).json({ message: "User not found" });

    const match = await bcrypt.compare(password, rows[0].password);

    if (!match)
      return res.status(401).json({ message: "Wrong password" });

    res.json({
      student: {
        id: rows[0].id,
        name: rows[0].sname,
        email: rows[0].email,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ ONLY ONE GET ROUTE
// ✅ correct
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM students");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});




router.delete("/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.execute("DELETE FROM students WHERE id = ?", [id]);

    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete failed" });
  }
});



router.put("/update/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { sname, phone, branch, address } = req.body;

    await pool.execute(
      "UPDATE students SET sname=?, phone=?, branch=?, address=? WHERE id=?",
      [sname, phone, branch, address, id]
    );

    res.json({ message: "Student updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Update failed" });
  }
});


router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM students WHERE id = ?",
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "DB Error" });
  }
});


module.exports = router;