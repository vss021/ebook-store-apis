import mongoose from "mongoose";

const connection = async () => {
    try {
        if (!process.env.MONGO_URL) {
            throw new Error("MONGO_URL is not defined in environment variables.");
        }

        await mongoose.connect(process.env.MONGO_URL,{
            dbName: "BOOK_STORE",
          });
        console.log("Connected to DB successfully");
    } catch (error) {
        console.error("Error connecting to DB:", error.message);
    }
};

export default connection;
