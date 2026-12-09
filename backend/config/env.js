const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const defaultCorsOrigins = [
  "https://digital-library-management.onrender.com",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];
const configuredCorsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongodbUri: process.env.MONGODB_URI || "mongodb+srv://santhoshrvs26_db_user:Santhosh8380@cluster0.yqwjwrh.mongodb.net/",
  jwtSecret: process.env.JWT_SECRET || "dev_fallback_secret_change_me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigins: [...new Set([...defaultCorsOrigins, ...configuredCorsOrigins])],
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
