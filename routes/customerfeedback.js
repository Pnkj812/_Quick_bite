// customerfeedback.js
const review = (db) => (req, res) => {
  const { name, email, no, comment, star } = req.body;

  // Validate star rating
  const rating = parseInt(star);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).send("Invalid rating. Please select 1-5 stars.");
  }

  // Insert feedback into database
  const sql = `
    INSERT INTO feedback (name, email, mobile, comment, rating)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [name, email, no, comment, rating], (err, result) => {
    if (err) {
      console.error("Error inserting feedback:", err);
      return res.status(500).send("Something went wrong");
    }

    console.log("Feedback inserted with ID:", result.insertId);
    res.send("<h2>Thank you for your feedback! ✅</h2>");
  });
};

module.exports = { review };
