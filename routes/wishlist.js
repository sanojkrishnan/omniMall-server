const express = require("express");
const {
  toggleWishlist,
  fetchWishlist,
  fetchAllWishlists,
} = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();

router.use(userAuth);

router.get("/", fetchWishlist);
router.get("/unique", fetchAllWishlists);
router.post("/toggle", toggleWishlist);

module.exports = router;
