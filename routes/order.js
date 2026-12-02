const express = require("express");
const {
  createOrder,
  findSingleOrder,
  createInvoice,
  cancelOrder,
  returnOrder,
  findOrders,
  countOrders
} = require("../controller");
const { userAuth } = require("../middleware/tockenVerify");

const router = express.Router();
router.use(userAuth);

router.post("/create-order", createOrder);
router.get("/fetch-orders", findOrders);
router.get("/fetch-single-order/:orderId", findSingleOrder);
router.get("/invoice/:orderId", createInvoice);
router.patch("/cancel-order/:orderId", cancelOrder);
router.patch("/return-order/:orderId", returnOrder);
router.get("/count", countOrders);

module.exports = router;
