const express = require("express");
const bcrypt = require("bcrypt");
const path = require("path");
const db = require("../db"); // ✅ correct path

const router = express.Router();

// Handle signup POST
router.post("/", async (req, res) => {
  console.log("Signup request received:", req.body);

  const { Email, Password } = req.body;
  const hashedPassword = await bcrypt.hash(Password, 10);

  const sql = "INSERT INTO users (email, password) VALUES (?, ?)";
  db.query(sql, [Email, hashedPassword], (err) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.send("Email already exists!");
      }
      console.error("Database error:", err);
      return res.status(500).send("Internal server error");
    }
    // After successful signup, send login page
    return res.sendFile(path.join(__dirname, "../views/Login.html"));
  });
});

module.exports = router;
