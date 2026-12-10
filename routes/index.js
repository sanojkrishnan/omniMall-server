const config = require("../config/config");
const {
  createAuthLimiter,
  createOTPLimiter,
  createOTPResendLimiter,
  createAdminSellerLimiter,
  createProductCartCategoryLimiter,
  createAddressOrderPaymentCouponLimiter,
} = require("../middleware/setup"); //limits the authentication calls

const authRoutes = require("./auth"); //path for authentication
const OTPRoutes = require("./OTP"); //path for OTP
const OTPResentRoutes = require("./OTPResent"); //path for OTP resent
const adminRoutes = require("./admin"); //path for admin
const sellerRoutes = require("./seller"); //path for sellers
const productRoutes = require("./product"); //path for products
const categoryRoutes = require("./category"); //path for categories
const cartRoutes = require("./cart"); //path for cart
const couponRoutes = require("./coupon"); //coupon
const addressRoutes = require("./address"); //address
const orderRoutes = require("./order"); //order
const paymentRoutes = require("./payment"); //payment
const paymentMethodRoutes = require("./paymentMethod"); //payment
const wishlistRoutes = require("./wishlist"); //payment

const setupRoutes = (app) => {
  //main protected routes
  const authLimiter = createAuthLimiter();
  const productCartCategoryLimiter = createProductCartCategoryLimiter();
  const orderAddressPaymentCouponLimiter =
    createAddressOrderPaymentCouponLimiter();
  const OTPLimiter = createOTPLimiter();
  const OTPResendLimiter = createOTPResendLimiter();
  const adminSellerLimiter = createAdminSellerLimiter();

  const shouldUseAuthLimiter = config.NODE_ENV === "production";

  app.use(
    "/api/auth",
    ...(shouldUseAuthLimiter ? [authLimiter] : []),
    authRoutes,
  );
  app.use("/api/OTP", ...(shouldUseAuthLimiter ? [OTPLimiter] : []), OTPRoutes);
  app.use(
    "/api/OTP/resend",
    ...(shouldUseAuthLimiter ? [OTPResendLimiter] : []),
    OTPResentRoutes,
  );
  app.use(
    "/api/admin",
    ...(shouldUseAuthLimiter ? [adminSellerLimiter] : []),
    adminRoutes,
  );
  app.use(
    "/api/product",
    ...(shouldUseAuthLimiter ? [productCartCategoryLimiter] : []),
    productRoutes,
  );
  app.use(
    "/api/seller",
    ...(shouldUseAuthLimiter ? [adminSellerLimiter] : []),
    sellerRoutes,
  );
  app.use(
    "/api/category",
    ...(shouldUseAuthLimiter ? [productCartCategoryLimiter] : []),
    categoryRoutes,
  );
  app.use(
    "/api/cart",
    ...(shouldUseAuthLimiter ? [productCartCategoryLimiter] : []),
    cartRoutes,
  );
  app.use(
    "/api/coupon",
    ...(shouldUseAuthLimiter ? [orderAddressPaymentCouponLimiter] : []),
    couponRoutes,
  );
  app.use(
    "/api/address",
    ...(shouldUseAuthLimiter ? [orderAddressPaymentCouponLimiter] : []),
    addressRoutes,
  );
  app.use(
    "/api/orders",
    ...(shouldUseAuthLimiter ? [orderAddressPaymentCouponLimiter] : []),
    orderRoutes,
  );
  app.use(
    "/api/payment",
    ...(shouldUseAuthLimiter ? [orderAddressPaymentCouponLimiter] : []),
    paymentRoutes,
  );
  app.use(
    "/api/payment-methods",
    ...(shouldUseAuthLimiter ? [orderAddressPaymentCouponLimiter] : []),
    paymentMethodRoutes,
  );
  app.use(
    "/api/wishlist",
    ...(shouldUseAuthLimiter ? [productCartCategoryLimiter] : []),
    wishlistRoutes,
  );
};

module.exports = {
  setupRoutes,
};
