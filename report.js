// routes/report.js
const express = require("express");
const router  = express.Router();
const db      = require("../db"); // apna db connection path yahan set karo

// ── GET /report ──────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {

    // 1. SUMMARY STATISTICS
    const [[summary]] = await db.promise().query(`
      SELECT
        (SELECT COUNT(*) FROM students)                       AS total_students,
        (SELECT COUNT(*) FROM companies)                      AS total_companies,
        (SELECT COUNT(*) FROM jobs WHERE status = 'verified') AS total_jobs,
        (SELECT COUNT(*) FROM shortlist)                      AS total_shortlisted,
        (SELECT COUNT(*) FROM selections)                     AS total_selected,
        ROUND(
          (SELECT COUNT(*) FROM selections) /
          NULLIF((SELECT COUNT(*) FROM students), 0) * 100
        , 1)                                                  AS placement_rate
    `);

    // 2. BRANCH-WISE PLACEMENT
    const [branch_wise] = await db.promise().query(`
      SELECT
        s.branch,
        COUNT(DISTINCT s.id)   AS total,
        COUNT(DISTINCT sh.id)  AS shortlisted,
        COUNT(DISTINCT sel.id) AS selected,
        ROUND(
          COUNT(DISTINCT sel.id) /
          NULLIF(COUNT(DISTINCT s.id), 0) * 100
        , 1) AS placement_rate
      FROM students s
      LEFT JOIN shortlist  sh  ON sh.student_id  = s.id
      LEFT JOIN selections sel ON sel.student_id = s.id
      GROUP BY s.branch
      ORDER BY total DESC
    `);

    // 3. COMPANY-WISE PLACEMENT
    const [company_wise] = await db.promise().query(`
      SELECT
        c.company_id,
        c.name                     AS company_name,
        COUNT(DISTINCT j.job_id)   AS jobs_posted,
        COUNT(DISTINCT sh.id)      AS shortlisted,
        COUNT(DISTINCT sel.id)     AS selected
      FROM companies c
      LEFT JOIN jobs       j   ON j.company_id   = c.company_id
      LEFT JOIN shortlist  sh  ON sh.job_id      = j.job_id
      LEFT JOIN selections sel ON sel.company_id = c.company_id
      GROUP BY c.company_id, c.name
      ORDER BY selected DESC
    `);

    // 4. ALL SHORTLISTED STUDENTS
    const [shortlisted] = await db.promise().query(`
      SELECT
        sh.id,
        s.sname,
        s.email,
        s.branch,
        j.title   AS job_title,
        c.name    AS company_name,
        sh.shortlisted_at
      FROM shortlist sh
      JOIN students  s ON s.id         = sh.student_id
      JOIN jobs      j ON j.job_id     = sh.job_id
      JOIN companies c ON c.company_id = j.company_id
      ORDER BY sh.shortlisted_at DESC
    `);

    // 5. ALL FINALLY SELECTED STUDENTS
    const [selections] = await db.promise().query(`
      SELECT
        sel.id,
        s.sname,
        s.email,
        s.branch,
        j.title   AS job_title,
        c.name    AS company_name,
        c.company_id,
        j.salary,
        sel.selected_at
      FROM selections sel
      JOIN students  s ON s.id         = sel.student_id
      JOIN jobs      j ON j.job_id     = sel.job_id
      JOIN companies c ON c.company_id = sel.company_id
      ORDER BY sel.selected_at DESC
    `);

    res.json({
      summary,
      branch_wise,
      company_wise,
      shortlisted,
      selections,
    });

  } catch (err) {
    console.error("Report error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
