import User from "../models/userSchema.js";

// add to card
export const addBooksToFavoriteCard = async (req, res) => {
  try {
    const { bookid, id } = req.headers;
    const userData = await User.findById(id);

    const isBookFavourite = userData.favoriteItems.includes(bookid);

    if (isBookFavourite) {
      return res
        .status(200)
        .json({ message: "Book is Already in Favourites!" });
    }
    await User.findByIdAndUpdate(id, { $push: { favoriteItems: bookid } });
    return res.status(200).json({ message: "Book is added to Favourites!" });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// remove from card
export const deleteBooksFromFavoriteCard = async (req, res) => {
  try {
    const { bookid, id } = req.headers;
    const userData = await User.findById(id);

    const isBookFavourite = userData.favoriteItems.includes(bookid);

    if (isBookFavourite) {
      await User.findByIdAndUpdate(id, { $pull: { favoriteItems: bookid } });
    }
    return res.status(200).json({ message: "Book is remove from Favourites!" });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// get all cart data

export const getAllFavoriteCardData = async (req, res) => {
  try {
    const {id} = req.headers;

    const userData = await User.findById(id).populate("favoriteItems");

    const cardData = userData.favoriteItems;

    res.status(200).json({
        status : "Success",
        data : cardData,
    })


  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};
