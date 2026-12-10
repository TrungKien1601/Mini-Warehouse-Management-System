const { env, validateEnv } = require("./config/env");
const { connectDb, disconnectDb } = require("./config/db");
const createApp = require("./app");

async function startServer() {
  validateEnv();
  await connectDb(env.connectionString);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Mini WMS API running on http://localhost:${env.port}`);
    console.log(`Swagger Docs available at http://localhost:${env.port}/api-docs`);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
