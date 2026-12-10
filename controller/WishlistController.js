const { wishlistService } = require("../services");
const { validateId } = require("../validation/validationHelper");
const BaseController = require("./BaseController");

class WishlistController extends BaseController {
  static fetchWishlist = BaseController.asyncHandler(async (req, res) => {
    const { id: userId } = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });

    const result = await wishlistService.fetchWishlist(userId);
    BaseController.sendSuccess(res, "Wishlist fetched", result, 200);
  });

  static fetchAllWishlists = BaseController.asyncHandler(async (req, res) => {
    const { id: userId } = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });

    const {
      page,
      limit,
      search,
      category,
      minPrice,
      maxPrice,
      priceSort,
      sort,
    } = req.query;
    const { uniqueProducts } = req.body;

    const result = await wishlistService.fetchWishlist(userId);
    BaseController.sendSuccess(res, "Wishlist fetched", result, 200);
  });

  static toggleWishlist = BaseController.asyncHandler(async (req, res) => {
    const { id: userId } = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const { id: productId } = BaseController.validateRequest(validateId, {
      id: req.body.productId,
    });

    const result = await wishlistService.toggleWishlist(userId, productId);

    BaseController.logAction(
      result.added ? "WISHLIST_ADDED" : "WISHLIST_REMOVED",
      req.user,
      { productId },
    );
    BaseController.sendSuccess(
      res,
      result.added ? "Added to wishlist" : "Removed from wishlist",
      result,
      200,
    );
  });
}

module.exports = WishlistController;
