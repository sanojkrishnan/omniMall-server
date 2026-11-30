const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const logger = require("./logger");
const config = require("../config/config");

let io;
let pubClient;
let subClient;

const initializeSocket = async (server) => {
  io = new Server(server, {
    cors: {
      // must be your FRONTEND origin, not the backend port
      origin: config.CORS.ORIGIN || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket"], // required when several workers run (no sticky sessions)
  });

  // Redis adapter: lets io.to(room).emit() reach sockets connected to ANY worker
  if (config.REDIS_URL) {
    const { createAdapter } = require("@socket.io/redis-adapter");
    const { createClient } = require("redis");

    pubClient = createClient({ url: config.REDIS_URL });
    subClient = pubClient.duplicate();
    pubClient.on("error", (err) => logger.error("Redis pub error:", err));
    subClient.on("error", (err) => logger.error("Redis sub error:", err));

    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    logger.info("Socket.IO Redis adapter enabled");
  } else if (
    process.env.WORKER_INDEX !== undefined ||
    process.env.NODE_APP_INSTANCE !== undefined
  ) {
    logger.warn(
      "Running multiple workers without REDIS_URL: socket notifications (ban, force logout, admin/seller updates) will only reach clients on the same worker",
    );
  }

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }

      const unverified = jwt.decode(token);
      if (!unverified?.role) return next(new Error("Invalid token"));

      const secret =
        unverified.role === "admin"
          ? config.JWT_SECRET.ADMIN_SECRET
          : config.JWT_SECRET.USER_SECRET;

      const decoded = jwt.verify(token, secret);

      socket.userId = decoded.id;
      socket.userRole = decoded.role || "user";
      next();
    } catch (error) {
      logger.error("Socket authentication error:", error);
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    logger.info(`User connected: ${socket.userId} (${socket.userRole})`);

    socket.join(`user_${socket.userId}`);

    if (socket.userRole === "admin") {
      socket.join("admin_room");
    } else if (socket.userRole === "seller") {
      socket.join("seller_room");
    }

    socket.on("disconnect", () => {
      logger.info(`User disconnected: ${socket.userId}`);
    });

    socket.on("check_user_status", (callback) => {
      if (typeof callback === "function") callback({ status: "checked" });
    });
  });

  logger.info("Socket.IO initialized successfully");
  return io;
};

const closeSocketAdapter = async () => {
  try {
    await Promise.all([pubClient?.quit(), subClient?.quit()]);
  } catch (err) {
    logger.error("Error closing Redis clients:", err);
  }
};

// notify all connected sellers
const notifySellers = (event, data) => {
  if (!io) return;
  io.to("seller_room").emit(event, data);
};

const notifyUserBanned = (userId, userName, bannedBy) => {
  if (!io) return;

  const notification = {
    type: "USER_BANNED",
    userId,
    userName,
    bannedBy,
    timestamp: new Date().toISOString(),
    message: "Your account has been banned. You will be logged out.",
  };

  io.to(`user_${userId}`).emit("user_banned", notification);

  io.to("admin_room").emit("user_status_changed", {
    type: "USER_BANNED",
    userId,
    userName,
    status: "banned",
    updatedBy: bannedBy,
    timestamp: new Date().toISOString(),
  });

  logger.info(`Ban notification sent to user ${userId} and all admins`);
};

// Currently not used (we force logout on ban)
const notifyUserUnbanned = (userId, userName, unbannedBy) => {
  if (!io) return;

  const notification = {
    type: "USER_UNBANNED",
    userId,
    userName,
    unbannedBy,
    timestamp: new Date().toISOString(),
    message:
      "Your account has been unbanned. You can now use the application normally.",
  };

  io.to(`user_${userId}`).emit("user_unbanned", notification);

  io.to("admin_room").emit("user_status_changed", {
    type: "USER_UNBANNED",
    userId,
    userName,
    status: "active",
    updatedBy: unbannedBy,
    timestamp: new Date().toISOString(),
  });

  logger.info(`Unban notification sent to user ${userId} and all admins`);
};

const notifyForceLogout = (userId, userName, loggedOutBy) => {
  if (!io) return;

  const notification = {
    type: "FORCE_LOGOUT",
    userId,
    userName,
    loggedOutBy,
    timestamp: new Date().toISOString(),
    message: "Session ended. You have been logged out.",
  };

  io.to(`user_${userId}`).emit("force_logout", notification);

  io.to("admin_room").emit("user_force_logout", {
    type: "FORCE_LOGOUT",
    userId,
    userName,
    loggedOutBy,
    timestamp: new Date().toISOString(),
  });

  logger.info(
    `Force logout notification sent to user ${userId} and all admins`,
  );
};

const notifyAdmins = (event, data) => {
  if (!io) return;
  io.to("admin_room").emit(event, data);
};

// NOTE: now async. Add `await` wherever these are called.
const isUserOnline = async (userId) => {
  if (!io) return false;
  const sockets = await io.in(`user_${userId}`).fetchSockets();
  return sockets.length > 0;
};

const getOnlineUsersCount = async () => {
  if (!io) return 0;
  const sockets = await io.fetchSockets();
  return new Set(sockets.map((s) => s.userId)).size;
};

module.exports = {
  initializeSocket,
  closeSocketAdapter,
  notifyUserBanned,
  notifyUserUnbanned,
  notifyForceLogout,
  notifyAdmins,
  isUserOnline,
  getOnlineUsersCount,
  notifySellers,
};
