const { PaymentService } = require("../services");
const {
  validateId,
  createRazorpayOrderSchema,
  verifyRazorpayPaymentSchema,
} = require("../validation");
const BaseController = require("./BaseController");

class PaymentController extends BaseController {
  static createRazorpayOrder = BaseController.asyncHandler(async (req, res) => {
    const orderId = req.body;
    const validatedUserId = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const orderedID = BaseController.validateRequest(
      createRazorpayOrderSchema,
      orderId,
    );

    const result = await PaymentService.createRazorpayOrder(
      validatedUserId.id,
      orderedID.orderId,
    );
    BaseController.logAction("RAZORPAY_ORDER_CREATE", req.user, { orderId });

    BaseController.sendSuccess(res, "Payment order created", result, 200);
  });

  static verifyRazorpayPayment = BaseController.asyncHandler(
    async (req, res) => {
      const orderId = req.body;
      const validatedUserId = BaseController.validateRequest(validateId, {
        id: req.user.id,
      });

      const validated = BaseController.validateRequest(
        verifyRazorpayPaymentSchema,
        orderId,
      );

      const result = await PaymentService.createRazorpayOrder(
        validatedUserId.id,
        validated.orderId,
      );
      BaseController.logAction("RAZORPAY_PAYMENT_VERIFY", req.user, {
        orderId: validated.orderId,
      });

      BaseController.sendSuccess(
        res,
        "Payment successful, order confirmed",
        result,
        200,
      );
    },
  );
}

module.exports = PaymentController;
