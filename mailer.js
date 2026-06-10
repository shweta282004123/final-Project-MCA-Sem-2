const nodemailer = require("nodemailer");

async function sendMail(to, subject, text) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
  const info = await transporter.sendMail({
    from: process.env.MAIL_USER,
    to,
    subject,
    text,
  });
  console.log("Mail sent:", info.response);
  return info;
}

module.exports = sendMail;
