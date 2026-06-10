const mysql = require("mysql");

const db = mysql.createConnection({
  host: "127.0.0.1",
  port: 3322,
  user: "root",
  password: "",
  database: "job-bridge3"
});

db.connect(err => {
  if (err) console.log("DB Error:", err);
  else console.log("MySQL Connected ✅");
});