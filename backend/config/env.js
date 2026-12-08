const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/digital_library",
  jwtSecret: process.env.JWT_SECRET || "dev_fallback_secret_change_me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  frontendApiBaseUrl: process.env.FRONTEND_API_BASE_URL || "/api",
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || '"Digital Library" <no-reply@digitallibrary.local>',
    adminEmail: process.env.ADMIN_NOTIFICATION_EMAIL || "admin@digitallibrary.local",
  },
};

module.exports = env;
