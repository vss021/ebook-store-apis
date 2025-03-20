import express from "express";
import authenticateToken from "../middlewares/authenticateToken.js";
import { addBookToCart, getCartData, removeFromCart } from "../controllers/addCardCpntrollers.js";
const router = express.Router();

router.put("/add", authenticateToken, addBookToCart);
router.put("/remove/:bookid", authenticateToken, removeFromCart);
router.get("/cart-data", authenticateToken, getCartData);

export default router;