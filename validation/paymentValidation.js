const Joi = require("joi");
const { customMessages } = require("./commonMessages");
const { orderIdValidation } = require("./orderValidation");

const createRazorpayOrderSchema = Joi.object({
  orderId: orderIdValidation,
}).messages(customMessages);

const verifyRazorpayPaymentSchema = Joi.object({
  orderId: orderIdValidation,
  razorpay_order_id: Joi.string()
    .pattern(/^order_[A-Za-z0-9]+$/)
    .required(),
  razorpay_payment_id: Joi.string()
    .pattern(/^pay_[A-Za-z0-9]+$/)
    .required(),
  razorpay_signature: Joi.string().hex().length(64).required(),
}).messages(customMessages);

module.exports = { createRazorpayOrderSchema, verifyRazorpayPaymentSchema };
