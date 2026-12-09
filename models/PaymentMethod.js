const mongoose = require("mongoose");

const paymentMethodSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ["card", "upi", "wallet", "netBanking"],
      required: true,
      immutable: true,
    },

    // card (the full number and CVV are never stored)
    brand: { type: String, trim: true },
    last4: { type: String, trim: true },
    nameOnCard: { type: String, trim: true },
    expiry: { type: String, trim: true }, // "MM/YY"

    // upi
    upiId: { type: String, trim: true, lowercase: true },
    nickname: { type: String, trim: true },

    // wallet
    provider: { type: String, trim: true },
    phone: { type: String, trim: true },

    // net banking
    bank: { type: String, trim: true },

    isDefault: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.userId;
        return ret;
      },
    },
  },
);

paymentMethodSchema.index({ userId: 1, createdAt: 1 });

// "MM/YY" is valid through the end of that month
paymentMethodSchema.virtual("isExpired").get(function () {
  if (this.type !== "card" || !this.expiry) return false;
  const [month, year] = this.expiry.split("/").map(Number);
  return new Date(2000 + year, month, 1) <= new Date();
});

// only one default method per user
paymentMethodSchema.statics.clearOtherDefaults = function (userId, keepId) {
  return this.updateMany(
    { userId, _id: { $ne: keepId }, isDefault: true },
    { $set: { isDefault: false } },
  );
};

module.exports = mongoose.model("PaymentMethod", paymentMethodSchema);
