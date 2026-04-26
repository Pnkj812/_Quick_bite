// routes/login.js
const express = require("express");
const bcrypt = require("bcrypt");
const path = require("path");
const db = require("../db");

const router = express.Router();

// Handle login POST
router.post("/", (req, res) => {
  console.log("Login request received:", req.body);

  const { Email, Password } = req.body;

  const sql = "SELECT * FROM users WHERE email = ?";
  db.query(sql, [Email], async (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).send("Internal server error");
    }

    if (results.length === 0) {
      return res.send("Invalid email or password");
    }

    const user = results[0];

    try {
      const isMatch = await bcrypt.compare(Password, user.password);

      if (isMatch) {
        req.session.user = user.email;
        console.log("Logged in as:", req.session.user);
        // Send homepage after login
        return res.sendFile(path.join(__dirname, "../views/HomePage.html"));
      } else {
        return res.send("Invalid email or password");
      }
    } catch (error) {
      console.error("Error comparing passwords:", error);
      return res.status(500).send("Internal server error");
    }
  });
});

module.exports = router;
