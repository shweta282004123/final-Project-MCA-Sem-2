const express  = require("express");
const sendMail = require("../utils/mailer");

const router = express.Router();

// ✅ SEND MAIL (React se call hota hai)
router.post("/send", async (req, res) => {
  const { to, subject, body } = req.body;

  if (!to || !subject || !body) {
    return res.status(400).json({ message: "to, subject, body required" });
  }

  try {
    await sendMail(to, subject, body); // ✅ body → text ke jagah pass ho raha hai
    res.json({ message: "Mail sent successfully" });

  } catch (err) {
    console.error("❌ MAIL ERROR:", err);
    res.status(500).json({ message: "Mail failed", error: err.message });
  }
});

module.exports = router;
