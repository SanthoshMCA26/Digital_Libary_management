const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");

const env = require("./config/env");
const sanitizeRequest = require("./middleware/sanitize");
const { apiLimiter } = require("./middleware/rateLimiter");
const { uploadDir } = require("./middleware/upload");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const memberRoutes = require("./routes/memberRoutes");
const issueRoutes = require("./routes/issueRoutes");
const returnRoutes = require("./routes/returnRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const contactRoutes = require("./routes/contactRoutes");

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

if (env.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeRequest);

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, status: "ok", timestamp: new Date().toISOString() });
});

app.get("/env.js", (req, res) => {
  res.type("application/javascript");
  res.send(
    `window.__ENV__ = Object.freeze({ API_BASE_URL: ${JSON.stringify(env.frontendApiBaseUrl)} });`
  );
});

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/returns", returnRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/contact", contactRoutes);

app.use("/uploads", express.static(uploadDir));

// Protect backend internals when serving the static frontend from the parent directory
app.use(["/backend", "/.git", "/.env"], (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

const frontendRoot = path.resolve(__dirname, "..");
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendRoot, "frontend", "index.html"));
});
app.use(express.static(frontendRoot));

app.use("/api", notFoundHandler);
app.use(errorHandler);

module.exports = app;
