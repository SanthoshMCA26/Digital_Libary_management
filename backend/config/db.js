const mongoose = require("mongoose");
const env = require("./env");

/**
 * Connect to MongoDB using Mongoose with clean logging.
 */
async function connectDB() {
  mongoose.set("strictQuery", true);
  const conn = await mongoose.connect(env.mongodbUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
