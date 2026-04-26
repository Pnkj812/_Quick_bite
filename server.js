const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const session = require("express-session");
require("dotenv").config();

// Import routes
const loginRoutes = require("./routes/login"); 
const signupRoutes = require("./routes/signup");
const cartRoutes = require("./routes/cart");
const adminRoutes = require("./routes/admin");
const { review } = require("./routes/customerfeedback");

const db = require("./db");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET || "dev_only_secret_change_me";

if (isProduction && !process.env.SESSION_SECRET) {
  console.error("SESSION_SECRET is required in production.");
  process.exit(1);
}

if (isProduction) {
  // Required when app runs behind Railway/other reverse proxies.
  app.set("trust proxy", 1);
}

// Session setup
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: isProduction,
    httpOnly: true,
    sameSite: "lax",
  },
}));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Serve HTML pages
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "views", "index.html")));
app.get("/login", (req, res) => res.sendFile(path.join(__dirname, "views", "Login.html")));
app.get("/signup", (req, res) => res.sendFile(path.join(__dirname, "views", "SignUp.html")));
app.get("/menu", (req, res) => res.sendFile(path.join(__dirname, "views", "MenuPage.html")));
app.get("/order", (req, res) => res.sendFile(path.join(__dirname, "views", "order.html")));
app.get("/feedback", (req, res) => res.sendFile(path.join(__dirname, "views", "feedback.html")));
app.get("/about", (req, res) => res.sendFile(path.join(__dirname, "views", "AboutUs.html")));
app.get("/contact", (req, res) => res.sendFile(path.join(__dirname, "views", "contactUs.html")));
app.get("/admin-dashboard", (req, res) => res.sendFile(path.join(__dirname, "views", "admin.html")));

// Feedback form submission
app.post("/feedback", review(db));

// Mount modular routes
app.use("/login", loginRoutes);  // POST /login route
app.use("/signup", signupRoutes);
app.use("/cart", cartRoutes);
app.use("/admin", adminRoutes);

// Place an order
app.post("/order", (req, res) => {
  const user = req.session.user || "guest";
  const items = JSON.stringify(req.body.items || []);

  const sql = "INSERT INTO orders (user_id, items, status) VALUES (?, ?, 'pending')";
  db.query(sql, [user, items], (err, result) => {
    if (err) {
      console.error("❌ Order insert failed:", err);
      return res.status(500).json({ error: "Order insert failed" });
    }
    res.json({ message: "✅ Order placed successfully", orderId: result.insertId });
  });
});

// Dynamic port
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
