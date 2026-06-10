const express = require("express");
const pool = require("../db");
const router = express.Router();

// GET company profile
router.get("/", async (req, res) => {
  try {
    const company_id = req.query.company_id;
    const [rows] = await pool.execute(
      "SELECT * FROM companies WHERE id=?", [company_id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false });

    const c = rows[0];
    res.json({
      success: true,
      data: {
        name: c.cname, industry: c.industry || "Information Technology",
        size: c.size || "51–200 employees", founded: c.founded || "",
        website: c.website || "", linkedin: c.linkedin || "",
        description: c.description || "", contactPerson: c.nrname || "",
        designation: c.designation || "HR Manager", email: c.email,
        phone: c.phone || "", city: c.city || "", state: c.state || "Maharashtra",
        gst: c.gst || "", cin: c.cin || "", pan: c.pan || "",
        status: c.status || "not_submitted", submittedAt: c.created_at || ""
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "DB Error" });
  }
});

// UPDATE company profile
router.put("/", async (req, res) => {
  try {
    const company_id = req.query.company_id;
    const { name, industry, size, founded, website, linkedin,
            description, contactPerson, designation, email,
            phone, city, state, gst, cin, pan } = req.body;

    await pool.execute(
      `UPDATE companies SET cname=?, industry=?, size=?, founded=?, website=?,
       linkedin=?, description=?, nrname=?, designation=?, email=?, phone=?,
       city=?, state=?, gst=?, cin=?, pan=? WHERE id=?`,
      [name, industry, size, founded, website, linkedin, description,
       contactPerson, designation, email, phone, city, state, gst, cin, pan, company_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: "Update failed" });
  }
});

// Send for verification
router.post("/verify", async (req, res) => {
  try {
    const company_id = req.query.company_id;
    await pool.execute(
      "UPDATE companies SET status='pending' WHERE id=?", [company_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

module.exports = router;