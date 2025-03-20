import express from "express";
import authenticateToken from "../middlewares/authenticateToken.js";
import { addBooksToFavoriteCard, deleteBooksFromFavoriteCard, getAllFavoriteCardData } from "../controllers/allFavoriteCardController.js";

const router = express.Router();

// add book to favorite card

router.put("/add", authenticateToken, addBooksToFavoriteCard);
router.put("/remove", authenticateToken, deleteBooksFromFavoriteCard);
router.get("/get", authenticateToken, getAllFavoriteCardData);


export default router;