const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  connectionString: process.env.CONNECTION_STRING || "",
  jwtSecret: process.env.JWT_SECRET || process.env.SECRET_KEY || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
};

function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

function validateEnv() {
  if (env.nodeEnv === "test") {
    if (!env.jwtSecret) {
      env.jwtSecret = "test-jwt-secret-key-for-integration-tests";
    }
    return;
  }
  if (!env.connectionString) {
    throw new Error("Missing CONNECTION_STRING environment variable");
  }
  if (!env.jwtSecret) {
    throw new Error("Missing JWT_SECRET environment variable");
  }
}

module.exports = { env, validateEnv, isCloudinaryConfigured };
