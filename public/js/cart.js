const express = require("express");
const db = require("./db");
const router = express.Router();

// Middleware to ensure user is logged in
function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).send("Not logged in");
  next();
}

// ✅ Get current cart items (not yet checked out)
router.get("/", requireLogin, (req, res) => {
  const sql = "SELECT * FROM cart WHERE email = ? AND order_id IS NULL";
  db.query(sql, [req.session.user], (err, results) => {
    if (err) return res.status(500).send("Database error");
    res.json(results);
  });
});

// ✅ Add or update item in cart
router.post("/", requireLogin, (req, res) => {
  const email = req.session.user;
  const { product_name, price, quantity } = req.body;

  if (!product_name || !price || !quantity)
    return res.status(400).send("Missing required fields");

  const total = price * quantity;

  const sqlCheck = `
    SELECT * FROM cart 
    WHERE email = ? AND product_name = ? AND order_id IS NULL
  `;

  db.query(sqlCheck, [email, product_name], (err, results) => {
    if (err) return res.status(500).send("Database error");

    if (results.length > 0) {
      // Update quantity and total
      const sqlUpdate = `
        UPDATE cart 
        SET quantity = ?, total = ? 
        WHERE id = ?
      `;
      db.query(sqlUpdate, [quantity, total, results[0].id], (err2) => {
        if (err2) return res.status(500).send("Update failed");
        res.send("Cart item updated");
      });
    } else {
      // Insert new item
      const sqlInsert = `
        INSERT INTO cart (email, product_name, price, quantity, total)
        VALUES (?, ?, ?, ?, ?)
      `;
      db.query(sqlInsert, [email, product_name, price, quantity, total], (err3) => {
        if (err3) return res.status(500).send("Insert failed");
        res.send("New cart item added");
      });
    }
  });
});

// ✅ Delete item from cart
router.delete("/", requireLogin, (req, res) => {
  const { product_name } = req.body;

  if (!product_name) return res.status(400).send("Missing product name");

  const sqlDelete = `
    DELETE FROM cart 
    WHERE email = ? AND product_name = ? AND order_id IS NULL
  `;
  db.query(sqlDelete, [req.session.user, product_name], (err) => {
    if (err) return res.status(500).send("Delete failed");
    res.send("Item removed from cart");
  });
});

// ✅ Checkout — Assign unique order_id to all current cart items
router.post("/checkout", requireLogin, (req, res) => {
  const email = req.session.user;

  // Get the next order_id
  const sqlGetMax = `SELECT MAX(order_id) as max_id FROM cart`;
  db.query(sqlGetMax, (err, result) => {
    if (err) return res.status(500).send("Error getting order ID");

    const newOrderId = (result[0].max_id || 0) + 1;

    const sqlUpdate = `
      UPDATE cart 
      SET order_id = ?, status = 'pending'
      WHERE email = ? AND order_id IS NULL
    `;
    db.query(sqlUpdate, [newOrderId, email], (err2) => {
      if (err2) return res.status(500).send("Checkout failed");
      res.json({ message: "Order placed", order_id: newOrderId });
    });
  });
});

module.exports = router;
