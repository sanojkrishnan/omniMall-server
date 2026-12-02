const Joi = require("joi");
const { customMessages } = require("./commonMessages");
// adjust the path to wherever your shared validation file lives

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// Luhn check for card numbers
const luhn = (value, helpers) => {
  let sum = 0;
  let double = false;
  for (let i = value.length - 1; i >= 0; i--) {
    let digit = Number(value[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0 ? value : helpers.error("any.invalid");
};

// labels feed the {#label} placeholder in customMessages.
// Field-level .messages() below only override the codes where a friendlier text helps.
const expiry = Joi.string()
  .trim()
  .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
  .label("Expiry")
  .messages({ "string.pattern.base": "Expiry must be in MM/YY format" });
const nameOnCard = Joi.string().trim().min(2).max(60).label("Name on card");
const upiId = Joi.string()
  .trim()
  .pattern(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/)
  .label("UPI ID")
  .messages({ "string.pattern.base": "Enter a valid UPI ID" });
const nickname = Joi.string().trim().max(30).allow("").label("Nickname");
const phone = Joi.string()
  .trim()
  .pattern(/^[6-9]\d{9}$/)
  .label("Mobile number")
  .messages({ "string.pattern.base": "Enter a valid 10-digit mobile number" });
const provider = Joi.string()
  .valid("Paytm", "PhonePe", "Amazon Pay", "Mobikwik")
  .label("Wallet");
const bank = Joi.string().trim().min(2).max(60).label("Bank");
const isDefault = Joi.boolean().label("Default method");

const createSchemas = {
  card: Joi.object({
    type: Joi.valid("card").required().label("Type"),
    cardNumber: Joi.string()
      .replace(/\s/g, "")
      .pattern(/^\d{12,19}$/)
      .custom(luhn)
      .label("Card number")
      .required()
      .messages({
        "string.pattern.base": "Enter a valid card number",
        "any.invalid": "Enter a valid card number",
      }),
    nameOnCard: nameOnCard.required(),
    expiry: expiry.required(),
    isDefault: isDefault.default(false),
  }),
  upi: Joi.object({
    type: Joi.valid("upi").required().label("Type"),
    upiId: upiId.required(),
    nickname,
    isDefault: isDefault.default(false),
  }),
  wallet: Joi.object({
    type: Joi.valid("wallet").required().label("Type"),
    provider: provider.required(),
    phone: phone.required(),
    isDefault: isDefault.default(false),
  }),
  netBanking: Joi.object({
    type: Joi.valid("netBanking").required().label("Type"),
    bank: bank.required(),
    isDefault: isDefault.default(false),
  }),
};

// the type can't change on edit, so it isn't part of these
const updateSchemas = {
  card: Joi.object({
    nameOnCard: nameOnCard.required(),
    expiry: expiry.required(),
    isDefault,
  }),
  upi: Joi.object({
    upiId: upiId.required(),
    nickname,
    isDefault,
  }),
  wallet: Joi.object({ phone: phone.required(), isDefault }),
  netBanking: Joi.object({ bank: bank.required(), isDefault }),
};

const run = (schema, body) => {
  const { value, error } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
    messages: customMessages,
  });
  if (error) {
    throw httpError(400, error.details.map((d) => d.message).join(", "));
  }
  return value;
};

const validateCreate = (body) => {
  const schema = createSchemas[body?.type];
  if (!schema) throw httpError(400, "Invalid payment method type");
  return run(schema, body);
};

const validateUpdate = (type, body) => run(updateSchemas[type], body);

module.exports = { validateCreate, validateUpdate, httpError };
