const mongoose = require("mongoose");

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "User not found"],
    },
    cart: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: [true, "Product not found"],
        },
        sellerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Seller",
          required: [true, "Seller not found"],
        },
        qnty: { type: Number, required: [true, "How much quantity"] },
      },
    ],
  },
  { timestamps: true },
);

cartSchema.methods.removeCartCore = function () {
  const cartObject = this.toObject();
  delete cartObject.userId;
  return cartObject;
};

module.exports = mongoose.model("Cart", cartSchema);
