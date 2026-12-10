const mongoose = require("mongoose");

async function connectDb(uri) {
  try {
    const conn = await mongoose.connect(uri);
    if (process.env.NODE_ENV !== "test") {
      console.log(`MongoDB connected: ${conn.connection.host}`);
    }
    return conn;
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    throw error;
  }
}

async function disconnectDb() {
  await mongoose.disconnect();
}

module.exports = { connectDb, disconnectDb };
