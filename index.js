require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");

const app = express();

// ✅ Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);
app.use(express.json());

// ✅ Import Routes
const authRoutes = require("./routes/auth");
const managerRoutes = require("./routes/manager");
const ordersRoutes = require("./routes/orders");
const tablesRoutes = require("./routes/tables");
const dashboardRoutes = require("./routes/dashboard");
const productsRoutes = require("./routes/products");
const otpRoutes = require('./routes/otp');


// ✅ Register Routes
app.use("/api/auth", authRoutes);
app.use("/api/manager", managerRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/tables", tablesRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productsRoutes);
app.use('/api/otp', otpRoutes);

// ✅ Base route for health check
app.get("/", (req, res) => {
  res.send("✅ FortiPOS Backend is running successfully");
});

// ✅ Safe route lister (no crash)
function listRoutes(app) {
  console.log("\n🛠 Listing registered routes:\n");

  const walkStack = (stack, basePath = "") => {
    stack.forEach((layer) => {
      // Route directly on app or router
      if (layer.route) {
        const routePath = basePath + layer.route.path;
        const methods = Object.keys(layer.route.methods)
          .map((m) => m.toUpperCase())
          .join(", ");
        console.log(`${methods.padEnd(10)} ${routePath}`);
      }

      // Router with nested stack
      else if (layer.name === "router" && layer.handle && layer.handle.stack) {
        let newBase = "";
        if (layer.regexp && layer.regexp.source) {
          newBase = layer.regexp
            .source.replace("^\\", "")
            .replace("\\/?(?=\\/|$)", "")
            .replace("(?=\\/|$)", "")
            .replace("^", "")
            .replace("$", "");
        }
        walkStack(layer.handle.stack, basePath + newBase);
      }
    });
  };

  if (app && app._router && app._router.stack) {
    walkStack(app._router.stack);
  } else {
    console.log("⚠️ No routes found or Express not initialized yet.");
  }

  console.log("\n✅ Route listing complete.\n");
}

listRoutes(app);

// ✅ Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
