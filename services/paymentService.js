const mongoose = require("mongoose");
const { NotFoundError, ValidationError } = require("../utils/errors");
const logger = require("../utils/logger");
const {
  validateCreate,
  validateUpdate,
} = require("../validation/paymentMethodValidation");
const PaymentMethod = require("../models/Payment");

/* ---------- helpers ---------- */
const detectBrand = (digits) => {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  return "RuPay";
};

const parseExpiry = (expiry) => {
  const [mm, yy] = expiry.split("/").map(Number);
  const expiryMonth = mm;
  const expiryYear = 2000 + yy;
  // a card is valid through the end of its expiry month
  if (new Date(expiryYear, expiryMonth, 1) <= new Date()) {
    throw new ValidationError("This card has expired");
  }
  return { expiryMonth, expiryYear };
};

// what makes a method "the same one" for duplicate checks
const identityOf = (data) => {
  switch (data.type) {
    case "card":
      return {
        brand: data.brand,
        last4: data.last4,
        expiryMonth: data.expiryMonth,
        expiryYear: data.expiryYear,
      };
    case "upi":
      return { upiId: data.upiId };
    case "wallet":
      return { provider: data.provider, phone: data.phone };
    default:
      return { bank: data.bank };
  }
};

class PaymentMethodService {
  // method must exist and belong to this user
  static async findOwned(userId, id) {
    if (!mongoose.isValidObjectId(id)) {
      throw new ValidationError("Invalid payment method");
    }
    const method = await PaymentMethod.findOne({ _id: id, user: userId });
    if (!method) throw new NotFoundError("Payment method not found");
    return method;
  }

  // exactly one default per user
  static async clearDefaults(userId, exceptId) {
    await PaymentMethod.updateMany(
      { user: userId, ...(exceptId && { _id: { $ne: exceptId } }) },
      { isDefault: false },
    );
  }

  static async fetchPaymentMethods(userId) {
    try {
      return await PaymentMethod.find({ user: userId }).sort({
        isDefault: -1,
        createdAt: -1,
      });
    } catch (error) {
      logger.error("Fetch payment methods error:", error);
      throw error;
    }
  }

  static async addPaymentMethod(userId, body) {
    try {
      const value = validateCreate(body);
      const { cardNumber, isDefault, ...rest } = value;

      const data = { ...rest, user: userId };
      if (value.type === "card") {
        // the full number is used here and then dropped
        Object.assign(data, {
          brand: detectBrand(cardNumber),
          last4: cardNumber.slice(-4),
          ...parseExpiry(value.expiry),
        });
        delete data.expiry;
      }

      const duplicate = await PaymentMethod.exists({
        user: userId,
        type: data.type,
        ...identityOf(data),
      });
      if (duplicate) {
        throw new ValidationError("This payment method is already saved");
      }

      const isFirst = !(await PaymentMethod.exists({ user: userId }));
      data.isDefault = isFirst || isDefault;
      if (data.isDefault) await PaymentMethodService.clearDefaults(userId);

      const created = await PaymentMethod.create(data);

      logger.info(`Payment method added: ${created._id}`);
      return created;
    } catch (error) {
      logger.error("Add payment method error:", error);
      throw error;
    }
  }

  static async updatePaymentMethod(userId, id, body) {
    try {
      const method = await PaymentMethodService.findOwned(userId, id);
      const value = validateUpdate(method.type, body);
      const { isDefault, expiry, ...fields } = value;

      if (method.type === "card") Object.assign(method, parseExpiry(expiry));
      Object.assign(method, fields);

      // a default can only be moved by choosing another one, never switched off
      if (isDefault && !method.isDefault) {
        await PaymentMethodService.clearDefaults(userId, method._id);
        method.isDefault = true;
      }

      await method.save();

      logger.info(`Payment method updated: ${method._id}`);
      return method;
    } catch (error) {
      logger.error("Update payment method error:", error);
      throw error;
    }
  }

  static async setDefaultPaymentMethod(userId, id) {
    try {
      const method = await PaymentMethodService.findOwned(userId, id);
      if (method.isExpired) {
        throw new ValidationError(
          "An expired card can't be the default method",
        );
      }

      await PaymentMethodService.clearDefaults(userId, method._id);
      method.isDefault = true;
      await method.save();

      logger.info(`Default payment method set: ${method._id}`);
      return method;
    } catch (error) {
      logger.error("Set default payment method error:", error);
      throw error;
    }
  }

  static async removePaymentMethod(userId, id) {
    try {
      const method = await PaymentMethodService.findOwned(userId, id);
      await method.deleteOne();

      // keep one default: promote the newest remaining method
      if (method.isDefault) {
        const next = await PaymentMethod.findOne({ user: userId }).sort({
          createdAt: -1,
        });
        if (next) {
          next.isDefault = true;
          await next.save();
        }
      }

      logger.info(`Payment method removed: ${method._id}`);
    } catch (error) {
      logger.error("Remove payment method error:", error);
      throw error;
    }
  }
}

module.exports = PaymentMethodService;
