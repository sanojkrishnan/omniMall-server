const express = require("express");
const {
  findPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  removePaymentMethod,
  setDefaultPaymentMethod,
} = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();
router.use(userAuth);

router.get("/", findPaymentMethods);
router.post("/", createPaymentMethod);
router.put("/:id", updatePaymentMethod);
router.patch("/:id/default", setDefaultPaymentMethod);
router.delete("/:id", removePaymentMethod);

module.exports = router;
