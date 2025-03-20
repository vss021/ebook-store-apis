import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connection from "./connection/connection.js";
import userRouter from "./routes/userRouter.js";
import adminRouter from "./routes/adminRouter.js";
import favoriteRouter from "./routes/favoriteRouter.js";
import addCartRouter from "./routes/addCartRouter.js";
import orderRouter from "./routes/orderRouter.js";


const app = express();
dotenv.config();
app.use(cors());
app.use(express.json());


app.use("/api/v1/user", userRouter);
app.use("/api/v1/books", adminRouter);
app.use("/api/v1/favorite", favoriteRouter);
app.use("/api/v1/cart", addCartRouter);
app.use("/api/v1/order", orderRouter);



connection();

export default app;

// admin1@gmail.com -> gmail
// admin1 -> userName
// admin123 -> pass