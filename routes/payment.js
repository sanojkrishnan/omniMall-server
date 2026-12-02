const express = require("express");
const {
  addPaymentMethod,
  findPaymentMethods,
  updatePaymentMethod,
  setDefaultPaymentMethod,
  removePaymentMethod,
} = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();
router.use(userAuth);

router.post("/add", addPaymentMethod);
router.get("/fetch", findPaymentMethods);
router.patch("/update/:id", updatePaymentMethod);
router.patch("/set-default/:id", setDefaultPaymentMethod);
router.delete("/remove/:id", removePaymentMethod);

module.exports = router;
