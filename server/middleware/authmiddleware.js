const jwt = require("jsonwebtoken");
const Admin = require("../models/user"); // Adjust path as per your project

module.exports = async (req, res, next) => {
    try {
        const token = req.header("Authorization")?.split(" ")[1]; // Get token from headers

        if (!token) {
            return res.status(401).json({ message: "No token provided, authorization denied" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET); // Verify token

        req.user = await Admin.findByPk(decoded.id); // Fetch admin user from DB

        if (!req.user) {
            return res.status(401).json({ message: "Invalid token, user not found" });
        }

        next();
    } catch (err) {
        console.error("Auth Error:", err);
        return res.status(401).json({ message: "Invalid token" });
    }
};
