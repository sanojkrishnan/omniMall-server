const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "User not found"],
      unique: true,
    },
    wishlist: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: [true, "Product not found"],
        },
      },
    ],
  },
  { timestamps: true },
);

wishlistSchema.methods.removeWishlistCore = function () {
  const wishlistObject = this.toObject();
  delete wishlistObject.userId;
  return wishlistObject;
};

module.exports = mongoose.model("Wishlist", wishlistSchema);
