import express from 'express';
import authenticateToken from "../middlewares/authenticateToken.js";
import { addNewBook, getAllBooksData, udateBook, getRecentBooks, deleteBook, getOneBooksData } from '../controllers/adminControllers.js';

const router = express.Router();

router.post("/add-book", authenticateToken, addNewBook)
router.put("/update", authenticateToken, udateBook);
router.delete("/delete", authenticateToken, deleteBook);


// public apis
router.get("/get-allbooks",  getAllBooksData);

router.get("/get-book/:bookid", getOneBooksData);

router.get("/get-newbooks",  getRecentBooks);

export default router;
