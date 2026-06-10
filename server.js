
require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const path    = require("path");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/company/pending-verify", async (req, res) => {
  try {
    const pool = require("./db");
    const [rows] = await pool.query("SELECT * FROM companies WHERE status = 'pending'");
    res.json(rows);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.use("/student",      require("./routes/student"));
app.use("/company",      require("./routes/company"));
app.use("/job",          require("./routes/job"));
app.use("/shortlist",    require("./routes/shortlist"));
 app.use("/shortlisted",  require("./routes/shortlist"));
app.use("/applications", require("./routes/applications"));
app.use("/interviews",   require("./routes/Interviews"));
// app.use("/selections",   require("./routes/Selections"));
app.use("/selections", require("./routes/Selections"));
app.use("/api/mail",     require("./routes/mail"));
app.use("/report",       require("./routes/report")); 
// app.use("/report", reportRoute);
app.get("/test", (req, res) => res.json({ msg: "Backend working!" }));

app.listen(7000, () => console.log("Server running on http://localhost:7000"));
