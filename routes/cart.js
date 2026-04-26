const express = require("express");
const db = require("../db");
const router = express.Router();

// ✅ Middleware: Require login
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not logged in" });
  }
  next();
}

// 🛒 GET cart (fetch items)
router.get("/", requireLogin, (req, res) => {
  const sql = "SELECT * FROM cart WHERE email = ? AND order_id IS NULL";
  db.query(sql, [req.session.user], (err, results) => {
    if (err) {
      console.error("❌ Cart fetch error:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json({ cart: results });
  });
});

// 🛒 POST cart (add or update item)
router.post("/", requireLogin, (req, res) => {
  const { product_name, price, quantity } = req.body;
  const user = req.session.user; // email

  if (!product_name || !price || !quantity) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const sqlCheck =
    "SELECT * FROM cart WHERE email=? AND product_name=? AND order_id IS NULL";
  db.query(sqlCheck, [user, product_name], (err, results) => {
    if (err) {
      console.error("❌ Cart check error:", err);
      return res.status(500).json({ error: err.message });
    }

    if (results.length > 0) {
      // ✅ Update existing item
      const sqlUpdate = "UPDATE cart SET quantity=?, total=? WHERE id=?";
      db.query(
        sqlUpdate,
        [quantity, price * quantity, results[0].id],
        (err2) => {
          if (err2) {
            console.error("❌ Cart update error:", err2);
            return res.status(500).json({ error: err2.message });
          }
          res.json({ message: "Cart updated" });
        }
      );
    } else {
      // ✅ Insert new item
      const sqlInsert =
        "INSERT INTO cart (email, product_name, price, quantity, total) VALUES (?,?,?,?,?)";
      db.query(
        sqlInsert,
        [user, product_name, price, quantity, price * quantity],
        (err3) => {
          if (err3) {
            console.error("❌ Cart insert error:", err3);
            return res.status(500).json({ error: err3.message });
          }
          res.json({ message: "Cart item added" });
        }
      );
    }
  });
});

// 🗑️ DELETE cart item
router.delete("/", requireLogin, (req, res) => {
  const { product_name } = req.body;
  if (!product_name)
    return res.status(400).json({ error: "Missing product name" });

  const sql =
    "DELETE FROM cart WHERE email=? AND product_name=? AND order_id IS NULL";
  db.query(sql, [req.session.user, product_name], (err) => {
    if (err) {
      console.error("❌ Cart delete error:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: "Deleted" });
  });
});

// ✅ Checkout - move cart → orders → clear cart
router.post("/checkout", requireLogin, (req, res) => {
  const user = req.session.user;

  // Step 1: Get cart items
  const sqlGetCart =
    "SELECT product_name, price, quantity FROM cart WHERE email=? AND order_id IS NULL";
  db.query(sqlGetCart, [user], (err, cartItems) => {
    if (err) {
      console.error("❌ Cart fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    if (cartItems.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }

    // Step 2: Insert into orders
    const sqlInsertOrder =
      "INSERT INTO orders (user_id, items, status) VALUES (?, ?, 'pending')";
    db.query(
      sqlInsertOrder,
      [user, JSON.stringify(cartItems)],
      (err2, result) => {
        if (err2) {
          console.error("❌ Order insert error:", err2);
          return res.status(500).json({ error: err2.message });
        }

        const newOrderId = result.insertId;

        // Step 3: Update cart rows with this order_id
        const sqlUpdateCart =
          "UPDATE cart SET order_id=?, status='pending' WHERE email=? AND order_id IS NULL";
        db.query(sqlUpdateCart, [newOrderId, user], (err3) => {
          if (err3) {
            console.error("❌ Cart update error:", err3);
            return res.status(500).json({ error: err3.message });
          }

          // Step 4: Clear cart rows
          const sqlClearCart =
            "DELETE FROM cart WHERE email=? AND order_id=?";
          db.query(sqlClearCart, [user, newOrderId], (err4) => {
            if (err4) {
              console.error("❌ Cart clear error:", err4);
              return res.status(500).json({ error: err4.message });
            }

            // Step 5: Respond success
            res.json({
              message: "✅ Order placed successfully",
              order_id: newOrderId,
            });
          });
        });
      }
    );
  });
});

module.exports = router;
