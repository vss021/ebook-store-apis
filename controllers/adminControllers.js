import Books from "../models/bookSchema.js";
import User from "../models/userSchema.js";

export const addNewBook = async (req, res) => {
  try {
    const { id } = req.headers;
    const userIsAdmin = await User.findById(id);

    if (userIsAdmin.role !== "admin") {
      return res
        .status(400)
        .json({ message: "You are not having access to perform admin work!" });
    }
    // console.log("Book Creating");
    const newBook = new Books({
      url: req.body.url,
      title: req.body.title,
      author: req.body.author,
      price: req.body.price,
      description: req.body.description,
      language: req.body.language,
    });

    await newBook.save();
    res.status(200).json({ message: "Book Added Successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const udateBook = async(req, res) => {
    try {
        const {bookid} = req.headers;

        await Books.findByIdAndUpdate(bookid, {
            url: req.body.url,
            title: req.body.title,
            author: req.body.author,
            price: req.body.price,
            description: req.body.description,
            language: req.body.language,
        });

        return res.status(200).json({message : "Books Data Updated!!"});
        
    } catch (error) {
        // console.log(error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const deleteBook = async(req, res) => {
    try {
        const {bookid} = req.headers;

        await Books.findByIdAndDelete(bookid);
        return res.status(200).json({message : "Book Deleted Successfully!", });

    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

// public apis

export const getAllBooksData = async(req, res) => {
    try {
        const booksData = await Books.find().sort({createdAt: -1});
        return res.status(200).json({
            status : "Success",
            data : booksData,
        });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

// recent 4 books free apis
export const getRecentBooks = async(req, res) => {
    try {
        const booksData = await Books.find().sort({createdAt : -1}).limit(4);
        return res.status(200).json({
            status : "Success",
            data : booksData,
        })
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

export const getOneBooksData = async(req, res) => {
    try {
        const {bookid} = req.params;
        const book = await Books.findById(bookid);
        res.json({
            status : "Success",
            data : book,
        })
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}


