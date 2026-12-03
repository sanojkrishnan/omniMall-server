const crypto = require("crypto");

const PAISE_PER_RUPEE = 100;

// rupees -> paise (integer). Razorpay only accepts whole paise.
// EPSILON avoids float errors like 1.005 * 100 = 100.49999
const toPaise = (rupees) => {
  const value = Number(rupees);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Amount must be a non-negative number");
  }
  return Math.round((value + Number.EPSILON) * PAISE_PER_RUPEE);
};

// paise -> rupees (2 decimals), e.g. for webhooks, refunds and the Payment model
const toRupees = (paise) => {
  const value = Number(paise);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Amount must be a non-negative number");
  }
  return Number((value / PAISE_PER_RUPEE).toFixed(2));
};

// HMAC SHA256 hex digest, the basis of every Razorpay signature
const hmacSha256 = (payload, secret) =>
  crypto.createHmac("sha256", secret).update(payload).digest("hex");

// constant-time compare, safe when the lengths differ
const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

// checkout signature: HMAC(razorpayOrderId|razorpayPaymentId) with the key secret
const generatePaymentSignature = (
  razorpayOrderId,
  razorpayPaymentId,
  secret = process.env.RAZORPAY_KEY_SECRET,
) => hmacSha256(`${razorpayOrderId}|${razorpayPaymentId}`, secret);

const isValidPaymentSignature = (
  razorpayOrderId,
  razorpayPaymentId,
  signature,
  secret = process.env.RAZORPAY_KEY_SECRET,
) =>
  safeEqual(
    generatePaymentSignature(razorpayOrderId, razorpayPaymentId, secret),
    signature,
  );

// webhook signature: HMAC(raw request body) with the WEBHOOK secret (a different secret)
const isValidWebhookSignature = (
  rawBody,
  signature,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET,
) => safeEqual(hmacSha256(rawBody, secret), signature);

module.exports = {
  toPaise,
  toRupees,
  generatePaymentSignature,
  isValidPaymentSignature,
  isValidWebhookSignature,
};
