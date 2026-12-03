const razorpay = require("../config/razorpay");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { NotFoundError, ValidationError } = require("../utils/errors");
const {
  toPaise,
  isValidPaymentSignature,
} = require("../utils/razorpayHelpers");
const logger = require("../utils/logger");

class PaymentService {
  static async createRazorpayOrder(userId, orderId) {
    try {
      const order = await Order.findForPayment(userId, orderId);
      if (!order) throw new NotFoundError("Order not found");

      if (order.paymentMethod === "cod") {
        throw new ValidationError(
          "Cash on delivery orders need no online payment",
        );
      }
      if (order.status === "cancelled") {
        throw new ValidationError("Cancelled orders cannot be paid");
      }
      if (order.paymentStatus === "paid") {
        throw new ValidationError("Order is already paid");
      }

      const amount = toPaise(order.total); // paise, from the stored order

      // retry after a dismissed popup: reuse the same razorpay order
      if (order.razorpayOrderId) {
        return {
          razorpayOrderId: order.razorpayOrderId,
          amount,
          currency: "INR",
        };
      }

      const rzpOrder = await razorpay.orders.create({
        amount,
        currency: "INR",
        receipt: order.orderId,
        notes: { orderId: order.orderId },
      });

      await Order.attachRazorpayOrder(userId, orderId, rzpOrder.id);

      logger.info(`Razorpay order created: ${rzpOrder.id} for ${orderId}`);
      return { razorpayOrderId: rzpOrder.id, amount, currency: "INR" };
    } catch (error) {
      logger.error("Create razorpay order error:", error);
      throw error;
    }
  }

  static async verifyRazorpayPayment(userId, data) {
    try {
      const {
        orderId,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      } = data;

      if (
        !isValidPaymentSignature(
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        )
      ) {
        throw new ValidationError("Payment verification failed");
      }

      const order = await Order.findForPayment(userId, orderId);
      if (!order) throw new NotFoundError("Order not found");

      // already verified (double click or retry): succeed without writing again
      if (order.paymentStatus === "paid") return order.getPublicProfile();

      if (order.razorpayOrderId !== razorpay_order_id) {
        throw new ValidationError("Payment does not match this order");
      }

      let payment;
      try {
        payment = await Payment.record({
          userId,
          order: order._id,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          amount: order.total,
        });
      } catch (err) {
        if (err.code === 11000) {
          // two verify calls raced, the other one already recorded it
          const latest = await Order.findForPayment(userId, orderId);
          return latest.getPublicProfile();
        }
        throw err;
      }

      const paid = await Order.markPaid(
        userId,
        orderId,
        razorpay_order_id,
        payment._id,
      );
      if (!paid) throw new ValidationError("Payment does not match this order");

      logger.info(`Order paid: ${orderId} (${razorpay_payment_id})`);
      return paid.getPublicProfile();
    } catch (error) {
      logger.error("Verify razorpay payment error:", error);
      throw error;
    }
  }
}

module.exports = PaymentService;
