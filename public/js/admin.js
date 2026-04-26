const express = require("express");
const router = express.Router();
const db = require("./db");

// ✅ Get all orders
router.get("/orders", (req, res) => {
  const sql = "SELECT * FROM orders ORDER BY created_at DESC";
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    // Parse items safely
    const orders = results.map(order => {
      let items = [];
      if (typeof order.items === "string") {
        try {
          items = JSON.parse(order.items);
        } catch (e) {
          console.warn(`Failed to parse items for order ${order.id}`);
        }
      } else if (Array.isArray(order.items)) {
        items = order.items;
      }
      return { ...order, items };
    });

    res.json({ orders });
  });
});

// ✅ Update order status
router.post("/update-order-status", (req, res) => {
  const { order_id, status } = req.body;

  // Validate input
  if (!order_id || !status) {
    return res.status(400).json({ error: "order_id and status are required" });
  }

  const validStatuses = ["pending", "completed", "cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }

  const sql = "UPDATE orders SET status = ? WHERE id = ?";
  db.query(sql, [status, order_id], (err, result) => {
    if (err) {
      console.error("Update failed:", err);
      return res.status(500).json({ error: "Update failed" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json({ message: "Status updated successfully", order: { id: order_id, status } });
  });
});

module.exports = router;
