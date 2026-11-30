const express = require("express");
const http = require("http");
const logger = require("./utils/logger");
const { setupMiddleware } = require("./middleware/setup");
const { setupRoutes } = require("./routes");
const { initializeSocket, closeSocketAdapter } = require("./utils/socket");
const { runSeeders } = require("./utils/seeder");
const config = require("./config/config");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const DBConnect = require("./config/database");

// Only one worker runs cron + seeders.
// PM2 sets NODE_APP_INSTANCE, cluster.js sets WORKER_INDEX, plain `node server.js` -> leader.
const isLeader =
  (process.env.NODE_APP_INSTANCE ?? process.env.WORKER_INDEX ?? "0") === "0";

class Server {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app); // HTTP server wrapping Express because we are using socket io
    this.port = config.PORT;
    this.io = null;
    this.shuttingDown = false;
  }

  async initialize() {
    try {
      await DBConnect.connect();
      setupMiddleware(this.app);
      setupRoutes(this.app);
      this.app.use(notFound);
      this.app.use(errorHandler);

      this.io = await initializeSocket(this.server);

      logger.info("Server initialized successfully");
    } catch (error) {
      logger.error("Server initialization failed:", error);
      process.exit(1);
    }
  }

  async start() {
    await this.initialize();

    this.server.listen(this.port, () => {
      logger.info(
        `Server running in ${config.NODE_ENV} mode on port ${this.port} (pid ${process.pid}${isLeader ? ", leader" : ""})`,
      );

      if (isLeader) {
        require("./jobs/couponStatusCron"); // starts the cron on import
        setTimeout(async () => {
          try {
            await runSeeders(); // wait for mongodb to warm up before seeding
          } catch (err) {
            logger.error("Seeding failed:", err);
          }
        }, 2000);
      }
    });

    this.setupGraceFullShutdown();
  }

  setupGraceFullShutdown() {
    const shutdown = async (signal) => {
      if (this.shuttingDown) return;
      this.shuttingDown = true;
      logger.info(`${signal} received. Shutting down gracefully...`);

      const force = setTimeout(() => {
        logger.warn("Forced shutdown after timeout");
        process.exit(1);
      }, 10000);
      force.unref();

      try {
        // io.close() disconnects websocket clients AND closes the http server,
        // letting in-flight requests finish. Without io, close the server directly.
        const closed = new Promise((resolve) => {
          if (this.io) this.io.close(() => resolve());
          else this.server.close(() => resolve());
        });
        this.server.closeIdleConnections?.(); // drop only idle keep-alive sockets
        await closed;
        logger.info("HTTP server closed");

        await closeSocketAdapter();
        await DBConnect.disconnect();
        logger.info("Graceful shutdown completed");
        process.exit(0);
      } catch (err) {
        logger.error("Error during shutdown:", err);
        process.exit(1);
      }
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  }
}

const appServer = new Server();
appServer.start();

module.exports = appServer.app;
