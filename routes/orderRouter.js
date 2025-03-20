import express from "express";
import authenticateToken from "../middlewares/authenticateToken.js";
import { changedOrderStatus, getAllOrders,  placeOrderFunction } from "../controllers/orderControllers.js";

const router = express.Router();

router.post("/place-order", authenticateToken, placeOrderFunction);
router.put("/order-status/:id", authenticateToken, changedOrderStatus);
router.get("/all-order", authenticateToken, getAllOrders);


export default router;