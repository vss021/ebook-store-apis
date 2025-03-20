import jwt from "jsonwebtoken";

const authenticateToken = (req, res, next) => {

    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "Unauthorized: Token is missing" });
    }

    jwt.verify(token, "bookstore123", (err, user) => {
        if (err) {
            return res.status(403).json({ message: "Forbidden: Invalid or expired token" });
        }

        req.user = user; // Add user data to request object
        next();
    });
};

export default authenticateToken;
