import User from "../models/userSchema.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  try {
    const { userName, email, password, address } = req.body;

    // Validate input
    if (!userName || !email || !password || !address) {
      return res.status(400).json({ message: "Please Provide All Data" });
    }

    if (userName.length < 3) {
      return res
        .status(400)
        .json({ message: "Username length should be greater than 3" });
    }

    // Check for unique userName
    const isUser = await User.findOne({ userName });
    if (isUser) {
      return res.status(400).json({ message: "User Name Already Exists!!" });
    }

    // Check for unique email
    const isEmail = await User.findOne({ email });
    if (isEmail) {
      return res.status(400).json({ message: "Email Already Exists!" });
    }

    // Validate password
    if (password.length <= 5) {
      return res
        .status(400)
        .json({ message: "Password length should be greater than 5!" });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    await User.create({
      userName,
      password: hashedPassword,
      email,
      address,
    });

    return res.status(200).json({ message: "SignUp Successfully!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { userName, password } = req.body;

    const existingUser = await User.findOne({ userName });

    if (!existingUser) {
      return res.status(400).json({ message: "Invalid User Credentials!" });
    }

    await bcrypt.compare(password, existingUser.password, (err, data) => {
      if (data) {
        const authClaims = [
          { name: existingUser.userName },
          { role: existingUser.role },
        ];

        const token = jwt.sign({ authClaims }, "bookstore123", {
          expiresIn: "30d",
        });
        return res
          .status(200)
          .json({
            id: existingUser._id,
            role: existingUser.role,
            token: token,
          });
      } else {
        return res.status(400).json({ message: "Invalid User Credentials !!" });
      }
    });
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error!!" });
  }
};

export const getUserData = async(req, res) => {
  try {
      const {id} = req.headers;
      const data = await User.findById(id).select('-password'); // password ex-clude not include
      res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error!!" });
  }
}


export const updateUserAddress = async(req, res) => {
  try {

    const {id} = req.headers;
    const {Address} = req.body;

    // console.log(Address);
    // Update the user's address in the database
    const user = await User.findByIdAndUpdate(
      id,
      { address: Address },
      { new: true } // Returns the updated document
    );

    // Check if the user exists
    if (!user) {
      return res.status(404).json({ message: "User not found!" });
    }

    // Respond with success message
    res.status(200).json({user, message : 'Address Updated!'});

  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error!!" });
  }
}
