const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    gateway: { type: String, enum: ["razorpay"], default: "razorpay" },
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String, required: true, unique: true }, // blocks a payment being recorded twice
    razorpaySignature: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 }, // in rupees, same unit as Order.total
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["captured", "failed"], default: "captured" },
  },
  { timestamps: true },
);

paymentSchema.statics.record = function (data) {
  return this.create(data);
};

paymentSchema.statics.findByRazorpayPaymentId = function (razorpayPaymentId) {
  return this.findOne({ razorpayPaymentId });
};

module.exports = mongoose.model("Payment", paymentSchema);
