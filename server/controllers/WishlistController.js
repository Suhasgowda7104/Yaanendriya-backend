const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Sequelize, literal } = require("sequelize");


exports.addToWishlist = async (req, res) => {
    try {
        const {  productId } = req.body.data;
        const userId = res.locals.jwtPayload.userId;


        const existingItem = await models.Wishlist.findOne({ where: { userId, productId } });
        if (existingItem) {
            return res.send({ status: false, message: "Product already in wishlist" });
        }

        const wishlistItem = await models.Wishlist.create({ userId, productId });
        res.send({ status: true, message: "Added to wishlist", data: wishlistItem });
    } catch (error) {
        console.error("Error adding to wishlist:", error);
        res.status(500).send({ status: false, message: "Internal server error" });
    }
};

exports.getWishlist = async (req, res) => {
    try {
       // const { userId } = req.query;
        const userId = res.locals.jwtPayload.userId;


        const wishlist = await models.Wishlist.findAll({
            where: { userId },
            include: [
                {
                    model: models.Product,
                    attributes: ["id", "name", "basePrice", "stock"],
                    include: [
                        {
                            model: models.ProductImage,
                            attributes: ["url"],
                            where: { isMain: true },
                            required: false,
                        },
                    ],
                },
            ],
        });

        res.send({ status: true, data: wishlist });
    } catch (error) {
        console.error("Error fetching wishlist:", error);
        res.status(500).send({ status: false, message: "Internal server error" });
    }
};

exports.removeFromWishlist = async (req, res) => {
    try {
        const {  productId } = req.body.data;
        const userId = res.locals.jwtPayload.userId;


        await models.Wishlist.destroy({ where: { userId, productId } });
        res.send({ status: true, message: "Removed from wishlist" });
    } catch (error) {
        console.error("Error removing from wishlist:", error);
        res.status(500).send({ status: false, message: "Internal server error" });
    }
};
