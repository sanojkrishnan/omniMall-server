const express = require("express");
const { verifyOTP, resendOTP } = require("../controller");

const router = express.Router();

//otp resent verification route
router.post("/resend-otp", resendOTP);

module.exports = router;
