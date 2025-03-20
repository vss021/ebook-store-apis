import Order from "../models/orderSchema.js";
import User from "../models/userSchema.js";

/**
 * working of place order
 *
 * => cart data -----> (On Clicking place my Order BTN)----> add card Data [user id and book id or (Create a order data with the help of user id and book id)] ------(Next) ------------> Update into user Model in order arry with order id ----------------(Next)------> Remove From Card data From User Model
 *
 * Status of Orer only Can admin change
 */

export const placeOrderFunction = async (req, res) => {
  try {
    const { id } = req.headers;
    const { order } = req.body;

    if (!order || order.length === 0) {
      return res.status(400).json({ message: "Order data is required" });
    }

    for (const orderData of order) {
      const newOrder = new Order({ user: id, book: orderData._id });

      // Save new order in DB
      const orderDataFromDb = await newOrder.save();

      // Update user: add to orders and remove from cart
      await User.findByIdAndUpdate(
        id,
        {
          $push: { orders: orderDataFromDb._id },
          $pull: { cart: orderData._id },
        },
      );
    }

    return res.json({
      status: "Success",
      message: "Order Placed Successfully!!",
    });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};


export const getUserOrderHistory = async (req, res) => {
  try {
    const { id } = req.headers;
    const userData = await User.findById(id).populate({
      path: "orders",
      populate: { path: "book" }, // User nodel field 
    });

    const ordersData = userData.orders.reverse();

    return res.json({
      status: "Success",
      data: ordersData,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// admin - get all user Data

export const getAllOrders = async (req, res) => {
  try {
    const userData = await Order.find()
      .populate({
        path: "book",
      })
      .populate({
        path: "user",
      })
      .sort({ createdAt: -1 });

      return res.json({
        status : "Success",
        data : userData,
      });

  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// admin -changed order status

export const changedOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;

    
    await Order.findByIdAndUpdate(id, {status : req.body.status});
    
    return res.json({
      status: "Success",
      message: "Status Updated Successfully!!",
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

