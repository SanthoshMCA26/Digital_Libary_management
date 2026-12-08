const connectDB = require("./config/db");
const env = require("./config/env");
const app = require("./app");

async function startServer() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`Digital Library server running at http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
