import express from "express";
import { getUserData, login, register, updateUserAddress, } from "../controllers/userControllers.js";
import authenticateToken from "../middlewares/authenticateToken.js";

const router = express.Router();

router.post("/sign-up", register);
router.post("/login", login);
router.get("/getuser", authenticateToken, getUserData );
router.put("/update-address", authenticateToken, updateUserAddress );




export default router;