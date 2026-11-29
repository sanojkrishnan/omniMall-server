const express = require("express");
const { verifyOTP, resendOTP } = require("../controller");

const router = express.Router();

//otp verification route
router.post("/verify-otp", verifyOTP);

module.exports = router;
