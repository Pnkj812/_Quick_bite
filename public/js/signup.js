// signup.js
const express = require("express");
const bcrypt = require("bcrypt");
const path = require("path");
const db = require("./db");

const router = express.Router();

// Serve signup page
router.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "SignUp.html"));
});

// Handle signup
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
    return res.sendFile(path.join(__dirname, "views", "Login.html"));
  });
});

module.exports = router;

