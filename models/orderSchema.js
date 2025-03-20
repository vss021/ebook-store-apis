import mongoose from 'mongoose';

const orderSchema = mongoose.Schema({
    user : {
        type : mongoose.Types.ObjectId,
        ref : "User",
    },

    book : {
        type : mongoose.Types.ObjectId,
        ref : "Books",
    },

    status : {
        type : String,
        default : "Order Placed",
        enum : ["Order Placed", "Out For Dellivery", "Dellivered", "Canceled"],
    },
}, {timestramps: true});

const Order = mongoose.model("Order", orderSchema);
export default Order; 