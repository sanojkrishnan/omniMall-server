require("dotenv").config();

module.exports = {
  PORT: process.env.PORT,

  MONGO_URL: process.env.MONGO_URL,

  CORS: {
    ORIGIN: process.env.CORS_STR,
    CREDENTIALS: true,
    METHODS: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    ALLOWED_HEADERS: ["Content-Type", "Authorization", "X-Requested-With"],
  },
  NODE_ENV: process.env.NODE_ENV,

  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000,

    // General API protection
    MAX_REQUESTS: 1000,

    // Authentication
    AUTH_MAX_REQUESTS: 5,

    // Product browsing
    PRODUCT_MAX_REQUESTS: 120,
    PRODUCT_WINDOW_MS: 60 * 1000,

    // Orders and payments
    ORDER_MAX_REQUESTS: 10,
    ORDER_WINDOW_MS: 60 * 1000,

    // OTP
    OTP_MAX_REQUESTS: 5,
    OTP_WINDOW_MS: 10 * 60 * 1000,

    // OTP resend
    OTP_RESEND_MAX_REQUESTS: 3,
    OTP_RESEND_WINDOW_MS: 10 * 60 * 1000,

    //admin
    ADMIN_MAX_REQUESTS: 60,
    ADMIN_WINDOW_MS: 60 * 1000,
  },

  //admin seed
  ADMIN_PASS: process.env.ADMIN_PASSWORD,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,

  //jwt
  JWT_SECRET: {
    USER_SECRET: process.env.JWT_USER_SECRET,
    ADMIN_SECRET: process.env.JWT_ADMIN_SECRET,
    SELLER_SECRET: process.env.JWT_SELLER_SECRET,
    EXPIRE_IN: process.env.JWT_EXPIRES_IN,
  },

  //cloudinary
  CLOUDINARY_SECRET: {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  },

  //nodemailer
  EMAIL: {
    EMAIL_USER: process.env.EMAIL_USER,
    EMAIL_PASS: process.env.EMAIL_PASS,
  },

  //reset password
  FRONTEND_URL: process.env.FRONTEND_URL,

  //google authentication
  GOOGLE: {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  },

  //redis
  REDIS_URL: process.env.REDIS_URL,
  WORKER_INDEX: process.env.WORKER_INDEX,
};
