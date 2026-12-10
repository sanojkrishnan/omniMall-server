const Wishlist = require("../models/Wishlist");
const logger = require("../utils/logger");

const toIds = (doc) =>
  (doc?.wishlist ?? []).map((w) => w.productId?.toString()).filter(Boolean);

class WishlistService {
  static async fetchWishlist(userId) {
    try {
      const doc = await Wishlist.findOne({ userId })
        .populate("wishlist.productId")
        .lean();

      if (!doc) return { productIds: [], products: [] };

      // filter(Boolean) drops products that were deleted after being wishlisted
      const products = doc.wishlist.map((w) => w.productId).filter(Boolean);

      return {
        productIds: products.map((p) => p._id.toString()),
        products,
      };
    } catch (error) {
      logger.error("Fetch wishlist error:", error);
      throw error;
    }
  }

  static async toggleWishlist(userId, productId) {
    try {
      const exists = await Wishlist.exists({
        userId,
        "wishlist.productId": productId,
      });

      const update = exists
        ? { $pull: { wishlist: { productId } } }
        : { $push: { wishlist: { productId } } };

      const doc = await Wishlist.findOneAndUpdate({ userId }, update, {
        new: true,
        upsert: !exists,
        runValidators: true,
      }).lean();

      return { added: !exists, productId, productIds: toIds(doc) };
    } catch (error) {
      logger.error("Toggle wishlist error:", error);
      throw error;
    }
  }
}

module.exports = WishlistService;
