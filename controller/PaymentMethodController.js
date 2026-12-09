const { PaymentMethodService } = require("../services");
const {
  validateId,
  paymentMethodTypeSchema,
  paymentMethodCreateSchemas,
} = require("../validation");
const BaseController = require("./BaseController");

class PaymentMethodController extends BaseController {
  static userIdFrom = (req) =>
    BaseController.validateRequest(validateId, { id: req.user.id }).id;

  static methodIdFrom = (req) =>
    BaseController.validateRequest(validateId, { id: req.params.id }).id;

  static findPaymentMethods = BaseController.asyncHandler(async (req, res) => {
    const userId = PaymentMethodController.userIdFrom(req);
    const result = await PaymentMethodService.list(userId);
    BaseController.logAction("PAYMENT_METHOD_FETCH", { userId });

    BaseController.sendSuccess(
      res,
      "Payment methods fetched successfully",
      result,
      200,
    );
  });

  static createPaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const userId = PaymentMethodController.userIdFrom(req);

    const result = await PaymentMethodService.create(userId, req.body);
    BaseController.logAction("PAYMENT_METHOD_ADD", {
      id: result.id,
      type: result.type,
    });

    BaseController.sendSuccess(
      res,
      "Payment method saved successfully",
      result,
      201,
    );
  });

  static updatePaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const userId = PaymentMethodController.userIdFrom(req);
    const methodId = PaymentMethodController.methodIdFrom(req);

    // the edit schema depends on the saved method's type, so the service validates the body
    const result = await PaymentMethodService.update(
      userId,
      methodId,
      req.body,
    );
    BaseController.logAction("PAYMENT_METHOD_UPDATE", {
      id: result.id,
      type: result.type,
    });

    BaseController.sendSuccess(
      res,
      "Payment method updated successfully",
      result,
      200,
    );
  });

  static setDefaultPaymentMethod = BaseController.asyncHandler(
    async (req, res) => {
      const userId = PaymentMethodController.userIdFrom(req);
      const methodId = PaymentMethodController.methodIdFrom(req);

      const result = await PaymentMethodService.setDefault(userId, methodId);
      BaseController.logAction("PAYMENT_METHOD_SET_DEFAULT", {
        id: result.id,
      });

      BaseController.sendSuccess(
        res,
        "Default payment method updated successfully",
        result,
        200,
      );
    },
  );

  static removePaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const userId = PaymentMethodController.userIdFrom(req);
    const methodId = PaymentMethodController.methodIdFrom(req);

    await PaymentMethodService.remove(userId, methodId);
    BaseController.logAction("PAYMENT_METHOD_REMOVE", { id: methodId });

    BaseController.sendSuccess(
      res,
      "Payment method removed successfully",
      { id: methodId },
      200,
    );
  });
}

module.exports = PaymentMethodController;
