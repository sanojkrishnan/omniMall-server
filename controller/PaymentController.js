const { PaymentMethodService } = require("../services");
const { validateId } = require("../validation");
const BaseController = require("./BaseController");

class PaymentMethodController extends BaseController {
  static findPaymentMethods = BaseController.asyncHandler(async (req, res) => {
    const validatedUserId = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const result = await PaymentMethodService.fetchPaymentMethods(
      validatedUserId.id,
    );
    BaseController.logAction("PAYMENT_METHOD_FETCH", req.user);

    BaseController.sendSuccess(
      res,
      "Payment methods fetched successfully",
      result,
      200,
    );
  });

  // the body is validated in the service: the rules depend on the method type
  static addPaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const validatedUserId = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const result = await PaymentMethodService.addPaymentMethod(
      validatedUserId.id,
      req.body,
    );
    // log ids only, never the request body (it can hold card details)
    BaseController.logAction("PAYMENT_METHOD_ADD", req.user, {
      paymentMethodId: result.id,
    });

    BaseController.sendSuccess(
      res,
      "Payment method added successfully",
      result,
      201,
    );
  });

  static updatePaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const validatedUserId = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const validatedMethodId = BaseController.validateRequest(validateId, {
      id: req.params.id,
    });
    const result = await PaymentMethodService.updatePaymentMethod(
      validatedUserId.id,
      validatedMethodId.id,
      req.body,
    );
    BaseController.logAction("PAYMENT_METHOD_UPDATE", req.user, {
      paymentMethodId: result.id,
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
      const validatedUserId = BaseController.validateRequest(validateId, {
        id: req.user.id,
      });
      const validatedMethodId = BaseController.validateRequest(validateId, {
        id: req.params.id,
      });
      const result = await PaymentMethodService.setDefaultPaymentMethod(
        validatedUserId.id,
        validatedMethodId.id,
      );
      BaseController.logAction("PAYMENT_METHOD_SET_DEFAULT", req.user, {
        paymentMethodId: result.id,
      });

      BaseController.sendSuccess(
        res,
        "Default payment method updated",
        result,
        200,
      );
    },
  );

  static removePaymentMethod = BaseController.asyncHandler(async (req, res) => {
    const validatedUserId = BaseController.validateRequest(validateId, {
      id: req.user.id,
    });
    const validatedMethodId = BaseController.validateRequest(validateId, {
      id: req.params.id,
    });
    await PaymentMethodService.removePaymentMethod(
      validatedUserId.id,
      validatedMethodId.id,
    );
    BaseController.logAction("PAYMENT_METHOD_REMOVE", req.user, {
      paymentMethodId: validatedMethodId.id,
    });

    BaseController.sendSuccess(
      res,
      "Payment method removed successfully",
      null,
      200,
    );
  });
}

module.exports = PaymentMethodController;

/*
  --- services/index.js: export it like OrderService ---
  const PaymentMethodService = require("./PaymentMethodService");
  module.exports = { ...existing, PaymentMethodService };

  --- controller/index.js: export it the same way OrderController is exported ---
  (the static handlers are own properties, so spreading or destructuring works)

  --- routes/payment.js (already mounted at /api/payment, with userAuth) ---
  const {
    findPaymentMethods,
    addPaymentMethod,
    updatePaymentMethod,
    setDefaultPaymentMethod,
    removePaymentMethod,
  } = require("../controller");

  router.get("/methods", findPaymentMethods);
  router.post("/methods", addPaymentMethod);
  router.put("/methods/:id", updatePaymentMethod);
  router.patch("/methods/:id/default", setDefaultPaymentMethod);
  router.delete("/methods/:id", removePaymentMethod);
*/
