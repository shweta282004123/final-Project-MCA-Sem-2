// company.js mein ye routes ADD karo (existing file ke end mein, module.exports se pehle)

// ── ADMIN: GET PENDING COMPANIES (for verification) ───────────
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

// ── ADMIN: VERIFY COMPANY PROFILE ─────────────────────────────
router.put("/:id/admin-verify", async (req, res) => {
  try {
    await pool.execute(
      "UPDATE companies SET status='verified' WHERE id=?",
      [req.params.id]
    );
    res.json({ message: "Company verified" });
  } catch (err) {
    res.status(500).json({ message: "Verify failed" });
  }
});

// ── ADMIN: REJECT COMPANY PROFILE ─────────────────────────────
router.put("/:id/admin-reject", async (req, res) => {
  try {
    await pool.execute(
      "UPDATE companies SET status='rejected' WHERE id=?",
      [req.params.id]
    );
    res.json({ message: "Company rejected" });
  } catch (err) {
    res.status(500).json({ message: "Reject failed" });
  }
});
