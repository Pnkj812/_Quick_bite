const express = require("express");
const router = express.Router();
const db = require("../db");

// 📦 Get all orders
router.get("/orders", (req, res) => {
  const sql = "SELECT * FROM orders ORDER BY created_at DESC";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Orders fetch error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    const orders = results.map(order => {
      let items = [];
      try {
        if (order.items) {
          if (typeof order.items === "string") {
            // ✅ parse string JSON
            items = JSON.parse(order.items);
          } else {
            // ✅ already object/array
            items = order.items;
          }
          if (!Array.isArray(items)) items = [];
        }
      } catch (err) {
        console.error("❌ JSON parse error:", err.message);
        items = [];
      }

      return {
        id: order.id,
        user_id: order.user_id,
        status: order.status,
        created_at: order.created_at,
        items
      };
    });

    res.json({ orders });
  });
});

// 🔄 Update order status
router.post("/update-order-status", (req, res) => {
  const { order_id, status } = req.body;

  if (!order_id || !status) {
    return res.status(400).json({ error: "order_id and status are required" });
  }

  const validStatuses = ["pending", "completed", "cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  // ✅ Update status in orders table
  const sqlOrder = "UPDATE orders SET status=? WHERE id=?";
  db.query(sqlOrder, [status, order_id], (err, result) => {
    if (err) {
      console.error("❌ Order status update error:", err);
      return res.status(500).json({ error: "Update failed" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    // ✅ Also update related cart rows
    const sqlCart = "UPDATE cart SET status=? WHERE order_id=?";
    db.query(sqlCart, [status, order_id], (err2) => {
      if (err2) {
        console.error("❌ Cart status sync error:", err2);
        return res.status(500).json({ error: "Order updated, but cart sync failed" });
      }

      res.json({ message: "✅ Status updated", order: { id: order_id, status } });
    });
  });
});

module.exports = router;
