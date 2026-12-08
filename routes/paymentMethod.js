const express = require("express");
const {
  fetchPaymentMethods,
  createPaymentMethod,
  editPaymentMethod,
  deletePaymentMethod,
  makeDefaultPaymentMethod,
} = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();
router.use(userAuth);

router.get("/", fetchPaymentMethods);
router.post("/", createPaymentMethod);
router.put("/:id", editPaymentMethod);
router.patch("/:id/default", makeDefaultPaymentMethod);
router.delete("/:id", deletePaymentMethod);

module.exports = router;
