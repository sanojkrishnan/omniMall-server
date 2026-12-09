const PaymentMethod = require("../models/PaymentMethod");
const { NotFoundError, ValidationError, AppError } = require("../utils/errors");
const logger = require("../utils/logger");
const {
  validateCreate,
  validateUpdate,
} = require("../validation/paymentMethodValidation");

const MAX_METHODS_PER_USER = 10;

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const detectBrand = (digits) => {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  return "Card";
};

// "MM/YY" is valid through the end of that month
const isPastExpiry = (expiry) => {
  const [month, year] = expiry.split("/").map(Number);
  return new Date(2000 + year, month, 1) <= new Date();
};

// what makes two saved methods "the same" for one user
const identityOf = (type, data) => {
  if (type === "card") {
    return { brand: data.brand, last4: data.last4, expiry: data.expiry };
  }
  if (type === "upi") return { upiId: data.upiId };
  if (type === "wallet") return { provider: data.provider, phone: data.phone };
  return { bank: data.bank };
};

class PaymentMethodService {
  static async findOwned(userId, methodId) {
    if (!OBJECT_ID_REGEX.test(String(methodId))) {
      throw new ValidationError("Invalid payment method");
    }
    const method = await PaymentMethod.findOne({ _id: methodId, userId });
    if (!method) throw new NotFoundError("Payment method not found");
    return method;
  }

  static async ensureNotDuplicate(userId, type, data, excludeId) {
    const filter = { userId, type, ...identityOf(type, data) };
    if (excludeId) filter._id = { $ne: excludeId };
    if (await PaymentMethod.exists(filter)) {
      throw new AppError("This payment method is already saved", 409);
    }
  }

  static async list(userId) {
    try {
      return await PaymentMethod.find({ userId }).sort({ createdAt: 1 });
    } catch (error) {
      logger.error("Fetch payment methods error:", error);
      throw error;
    }
  }

  static async create(userId, body) {
    try {
      const { type, cardNumber, ...fields } = validateCreate(body);
      const data = { ...fields };

      const count = await PaymentMethod.countDocuments({ userId });
      if (count >= MAX_METHODS_PER_USER) {
        throw new ValidationError(
          `You can save at most ${MAX_METHODS_PER_USER} payment methods`,
        );
      }

      if (type === "card") {
        // the full number is only used here for brand + last 4, then dropped
        data.brand = detectBrand(cardNumber);
        data.last4 = cardNumber.slice(-4);
        if (isPastExpiry(data.expiry)) {
          throw new ValidationError("This card has expired");
        }
      }

      await PaymentMethodService.ensureNotDuplicate(userId, type, data);

      // the first saved method becomes the default automatically
      const created = await PaymentMethod.create({
        ...data,
        userId,
        type,
        isDefault: data.isDefault || count === 0,
      });

      if (created.isDefault) {
        await PaymentMethod.clearOtherDefaults(userId, created._id);
      }

      logger.info(`Payment method added: ${created._id} (${type})`);
      return created;
    } catch (error) {
      logger.error("Add payment method error:", error);
      throw error;
    }
  }

  static async update(userId, methodId, body) {
    try {
      const method = await PaymentMethodService.findOwned(userId, methodId);
      const { isDefault, ...fields } = validateUpdate(method.type, body);

      // only reject a past expiry if the user is actually changing it,
      // so an expired card can still have its name edited
      if (
        method.type === "card" &&
        fields.expiry !== method.expiry &&
        isPastExpiry(fields.expiry)
      ) {
        throw new ValidationError("This card has expired");
      }

      await PaymentMethodService.ensureNotDuplicate(
        userId,
        method.type,
        { ...method.toObject(), ...fields },
        method._id,
      );

      method.set(fields);
      // an expired card can't become the default
      if (isDefault && !method.isExpired) method.isDefault = true;
      await method.save();

      if (method.isDefault) {
        await PaymentMethod.clearOtherDefaults(userId, method._id);
      }

      logger.info(`Payment method updated: ${method._id}`);
      return method;
    } catch (error) {
      logger.error("Update payment method error:", error);
      throw error;
    }
  }

  static async setDefault(userId, methodId) {
    try {
      const method = await PaymentMethodService.findOwned(userId, methodId);

      if (method.isExpired) {
        throw new ValidationError(
          "An expired card can't be the default method",
        );
      }

      if (!method.isDefault) {
        method.isDefault = true;
        await method.save();
      }
      await PaymentMethod.clearOtherDefaults(userId, method._id);

      logger.info(`Default payment method set: ${method._id}`);
      return method;
    } catch (error) {
      logger.error("Set default payment method error:", error);
      throw error;
    }
  }

  static async remove(userId, methodId) {
    try {
      const method = await PaymentMethodService.findOwned(userId, methodId);
      const wasDefault = method.isDefault;
      await method.deleteOne();

      // if the default was removed, promote the newest usable method
      let defaultId = null;
      if (wasDefault) {
        const remaining = await PaymentMethod.find({ userId }).sort({
          createdAt: -1,
        });
        const next = remaining.find((item) => !item.isExpired);
        if (next) {
          next.isDefault = true;
          await next.save();
          defaultId = next.id;
        }
      }

      logger.info(`Payment method removed: ${methodId}`);
      return { id: String(methodId), defaultId };
    } catch (error) {
      logger.error("Remove payment method error:", error);
      throw error;
    }
  }
}

module.exports = PaymentMethodService;
