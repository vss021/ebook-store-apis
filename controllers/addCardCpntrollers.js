import User from "../models/userSchema.js";

export const addBookToCart = async(req, res) => {

    try {
        
        const {bookid, id} = req.headers;

        const userData = await User.findById(id);

        const isBookInCart = userData.cart.includes(bookid);
        if(isBookInCart){
            return  res.json({
                status : "Success",
                message : "Book is Already in Cart",
            });
        }

        await User.findByIdAndUpdate(id, {
            $push : {cart : bookid},
        });

        return res.json({
            status : "Success",
            message : "Book is Added in Card"
        })

    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

export const removeFromCart = async(req, res) => {
    try {
        const {bookid} = req.params;
        const {id} = req.headers;

        await User.findByIdAndUpdate(id, {
            $pull : {cart : bookid},
        });

        return res.json({
            status : "Success",
            message : "Book Removes from Cart Successfully",
        });
        
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

export const getCartData = async(req, res) => {
    try {
        const {id} = req.headers;

        const userData = await User.findById(id).populate("cart");
        const cartData = userData.cart.reverse();

        return res.json({
            status : "Success",
            data : cartData,
        });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}