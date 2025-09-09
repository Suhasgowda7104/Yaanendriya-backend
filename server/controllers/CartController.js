const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Sequelize, literal } = require("sequelize");


exports.addToCart = async (req, res) => {
    try {
        const { productId, quantity, pricePerUnit } = req.body.data;
        const userId = res.locals.jwtPayload.userId; // Extract user ID from JWT
        // const userId = '88194eae-8b56-4d24-957f-3fbe81ab65d0';
        // Validate input
        if (!userId || !productId || !quantity || !pricePerUnit) {
            return res.status(400).send({ status: false, message: "All fields are required" });
        }

        // Check if the item already exists in the user's cart
        let cartItem = await models.CartItem.findOne({
            where: { userId, productId }
        });

        if (cartItem) {
            // If item exists, update the quantity
            cartItem.quantity += quantity;
            await cartItem.save();
        } else {
            // If item does not exist, create a new entry
            cartItem = await models.CartItem.create({
                userId,
                productId,
                quantity,
                pricePerUnit
            });
        }

        res.send({ status: true, data: cartItem });

    } catch (error) {
        console.error("Error adding item to cart:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};


exports.removeFromCart = async (req, res) => {
    try {
        const { productId } = req.body.data;
        const userId = res.locals.jwtPayload.userId; // Extract user ID from JWT
        //const userId = '88194eae-8b56-4d24-957f-3fbe81ab65d0';

        // Validate input
        if (!userId || !productId) {
            return res.status(400).send({ status: false, message: "userId and productId are required" });
        }

        // Find the cart item
        const cartItem = await models.CartItem.findOne({
            where: { userId, productId }
        });

        if (!cartItem) {
            return res.status(404).send({ status: false, message: "Item not found in cart" });
        }

        // Remove item from cart
        await cartItem.destroy();

        res.send({ status: true, message: "Item removed from cart successfully" });

    } catch (error) {
        console.error("Error removing item from cart:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};



exports.getCartSummary = async (req, res) => {
    try {
        // Extract userId from JWT (hardcoded for testing)
        const userId = res.locals.jwtPayload.userId;
        //  const userId = '88194eae-8b56-4d24-957f-3fbe81ab65d0';

        if (!userId) {
            return res.status(400).send({ status: false, message: "userId is required" });
        }

        // ✅ Proper distinct count using raw query
        const productCountResult = await models.CartItem.findOne({
            where: { userId },
            attributes: [[Sequelize.fn("COUNT", Sequelize.fn("DISTINCT", Sequelize.col("productId"))), "productCount"]],
            raw: true,
        });

        const productCount = productCountResult ? parseInt(productCountResult.productCount, 10) : 0;

        // ✅ Correct sum calculation with case-sensitive column reference
        const totalAmountResult = await models.CartItem.findOne({
            where: { userId },
            attributes: [[literal(`COALESCE(SUM("quantity" * "pricePerUnit"), 0)`), "totalAmount"]],
            raw: true,
        });

        const totalAmount = totalAmountResult ? parseFloat(totalAmountResult.totalAmount) : 0;

        res.send({
            status: true,
            productCount,
            totalAmount,
        });

    } catch (error) {
        console.error("Error fetching cart summary:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};

exports.getCartItems = async (req, res) => {
    try {
        // Extract userId from JWT (for testing, using hardcoded value)
        const userId = res.locals.jwtPayload.userId;

        if (!userId) {
            return res.status(400).send({ status: false, message: "userId is required" });
        }

        // Fetch cart items with product details
        const cartItems = await models.CartItem.findAll({
            where: { userId },
            include: [
                {
                    model: models.Product,
                    attributes: ['id', 'name', 'basePrice', 'mrp', 'stock', 'isActive'],
                    include: [
                        {
                            model: models.ProductImage,
                            attributes: ['url'],
                            limit: 1 // Get only the first image
                        }
                    ]
                }
            ],
            attributes: ['id', 'quantity', 'pricePerUnit'],
            nest: true
        });

        // Calculate total cart value (ensure values are parsed properly)
        let totalCartAmount = 0;
        const formattedCartItems = cartItems.map(item => {
            const quantity = parseFloat(item.quantity) || 0;
            const pricePerUnit = parseFloat(item.pricePerUnit) || 0;
            const totalAmount = quantity * pricePerUnit; // Calculate manually

            totalCartAmount += totalAmount;

            return {
                id: item.id,
                quantity,
                pricePerUnit,
                totalAmount,
                product: {
                    id: item.Product?.id,
                    name: item.Product?.name,
                    basePrice: item.Product?.basePrice,
                    mrp: item.Product?.mrp,
                    stock: item.Product?.stock,
                    isActive: item.Product?.isActive,
                    url: item.Product?.ProductImages?.length ? item.Product.ProductImages[0].url : null
                }
            };
        });

        // Fetch shipping amount from Settings
        const settings = await models.Settings.findOne({
            where: { is_Active: true },
            attributes: ['shipping_amount']
        });
        
        const shipping_amount = settings && settings.shipping_amount ? parseFloat(settings.shipping_amount) : 0;

        // Fetch applied coupon details
        const appliedCoupon = await models.AppliedCoupon.findOne({
            where: { userId },
            include: [
                {
                    model: models.CouponCode,
                    attributes: ['code', 'discountValue',]
                }
            ]
        });

        let couponCode = null;
        let discountAmount = 0;
            console.log("appliedCoupon11", appliedCoupon);
        if (appliedCoupon && appliedCoupon.CouponCode) {
            couponCode = appliedCoupon.CouponCode.code;
            discountAmount = Math.min(appliedCoupon.discountAmount, totalCartAmount); // Ensure discount isn't more than total amount
        }


        // Send response
        res.send({
            status: true,
            data: formattedCartItems,
            totalCartAmount,
            shipping_amount,
            coupon: couponCode ? { code: couponCode, discountAmount } : null,
            grandTotal: totalCartAmount + shipping_amount - discountAmount
        });

    } catch (error) {
        console.error("Error fetching cart items:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};



exports.updateCartItem = async (req, res) => {
    try {
        const userId = res.locals.jwtPayload.userId;
        //  const userId = '88194eae-8b56-4d24-957f-3fbe81ab65d0'; // Temporary hardcoded userId
        const { cartItemId } = req.params; // Extract cartItemId from URL
        const { quantity } = req.body.data; // Extract new quantity from body

        if (!cartItemId || quantity === undefined) {
            return res.status(400).send({ status: false, message: "cartItemId and quantity are required" });
        }

        // Check if cart item exists
        const cartItem = await models.CartItem.findOne({
            where: { id: cartItemId, userId },
            include: [{ model: models.Product, attributes: ['id', 'stock'] }] // Fetch product stock
        });

        if (!cartItem) {
            return res.status(404).send({ status: false, message: "Cart item not found" });
        }

        // If quantity is 0, remove item from cart
        if (quantity === 0) {
            await cartItem.destroy();
            return res.send({ status: true, message: "Item removed from cart" });
        }

        // Check stock availability
        if (quantity > cartItem.Product.stock) {
            return res.status(400).send({ status: false, message: "Not enough stock available" });
        }

        // Update cart item quantity
        await cartItem.update({ quantity });

        res.send({ status: true, message: "Cart item updated successfully", updatedQuantity: quantity });

    } catch (error) {
        console.error("Error updating cart item:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};


exports.removeCartItem = async (req, res) => {
    try {
        const { cartItemId } = req.params;

        if (!cartItemId) {
            return res.send({ status: false, message: "cartItemId is required" });
        }

        // Validate if the ID is a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(cartItemId)) {
            return res.status(400).send({ status: false, message: "Invalid cart item ID format" });
        }

        // Find the cart item
        const cartItem = await models.CartItem.findOne({ where: { id: cartItemId } });

        if (!cartItem) {
            return res.send({ status: false, message: "Cart item not found" });
        }

        // Delete the cart item
        await cartItem.destroy();

        res.send({ status: true, message: "Cart item removed successfully" });

    } catch (error) {
        console.error("Error removing cart item:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};

exports.validateCoupon = async (req, res) => {
    try {
        const userId = res.locals.jwtPayload.userId;

        const { couponCode, orderAmount } = req.body.data;

        if (!userId) {
            return res.send({ status: false, message: "User is not authenticated" });
        }

        if (!couponCode) {
            return res.send({ status: false, message: "Coupon code is required" });
        }

        //  Find the coupon
        const coupon = await models.CouponCode.findOne({
            where: { code: couponCode, isActive: true }
        });

        if (!coupon) {
            return res.send({ status: false, message: "Invalid or expired coupon code" });
        }

        //  Check user-wise coupon usage limit
        const userUsageCount = await models.Order.count({
            where: { userId, couponCodeId: coupon.id }
        });

        if (userUsageCount >= coupon.maxUsagePerUser) {
            return res.send({ status: false, message: "Coupon usage limit reached" });
        }

        //  Validate minimum order amount
        if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
            return res.send({ status: false, message: `Minimum order amount for this coupon is ${coupon.minOrderAmount}` });
        }

        //  Calculate discount
        let discountAmount = coupon.discountType === "percentage"
            ? (orderAmount * coupon.discountValue) / 100
            : coupon.discountValue;

        discountAmount = Math.min(discountAmount, orderAmount); // Ensure discount isn't greater than order amount

        //  Store applied coupon in `AppliedCoupon` table
        await models.AppliedCoupon.upsert({
            userId,
            couponCodeId: coupon.id,
            code: coupon.code,
            discountAmount
        });

        res.status(200).send({
            status: true,
            message: "Coupon applied successfully",
            data: {
                couponCode: coupon.code,
                discountAmount,
                finalAmount: orderAmount - discountAmount
            }
        });

    } catch (error) {
        console.error("Error applying coupon:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};

exports.removeCoupon = async (req, res) => {
    try {
        const userId = res.locals.jwtPayload.userId;

        if (!userId) {
            return res.send({ status: false, message: "User is not authenticated" });
        }

        // Delete the applied coupon for this user
        const deleted = await models.AppliedCoupon.destroy({ where: { userId } });

        if (deleted) {
            return res.send({ status: true, message: "Coupon removed successfully" });
        } else {
            return res.send({ status: false, message: "No active coupon found" });
        }
    } catch (error) {
        console.error("Error removing coupon:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};








