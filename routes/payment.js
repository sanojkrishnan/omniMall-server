const express = require("express");
const { createRazorpayOrder, verifyRazorpayPayment } = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();
router.use(userAuth);

router.post("/create-razorpay-order", createRazorpayOrder);
router.post("/verify-razorpay-payment", verifyRazorpayPayment);

module.exports = router;
