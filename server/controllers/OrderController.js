const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Sequelize, literal } = require("sequelize");

exports.getOrders = async (req, res) => {
    try {
        const userId = res.locals.jwtPayload.userId;

        if (!userId) {
            return res.status(400).json({ status: false, message: "User ID is required" });
        }

        const orders = await models.Order.findAll({
            where: { userId },
            include: [
                {
                    model: models.OrderItem,
                    attributes: ["productId", "quantity", "pricePerUnit"],
                    include:[
                        {
                            model:models.Product,
                            attributes:["name"],
                        }
                    ]
                },
                {
                    model: models.User,
                    attributes: ["name", "email"]
                }
            ],
            order: [["createdAt", "DESC"]]
        });

        if (!orders.length) {
            return res.status(404).json({ status: false, message: "No orders found" });
        }

        // Formatting response for Angular
        const formattedOrders = orders.map((order) => ({
            id: order.id,
            orderNumber: order.transactionId,
            invoiceNumber: order.invoiceNumber || "Not generated",
            date: order.createdAt,
            amount: order.totalAmount,
            shipping_amount: order.shippingAmount || 0,
            paymentStatus: order.status,
            paymentMethod: "Online",
            trackingNumber: order.trackingNumber || "Updating shortly", // Tracking number logic
            isShippingSameAsBilling: order.isShippingSameAsBilling || true,
            createdAt:order.createdAt
        }));

        res.json({ status: true, data: orders,data1:formattedOrders});
    } catch (error) {
        console.error("Error fetching orders:", error);
        res.status(500).json({ status: false, message: "Internal server error" });
    }
};

exports.getOrderDetails = async (req, res) => {
    try {
        const { orderId } = req.query;

        const order = await models.Order.findOne({
            where: { id: orderId },
            include: [
                {
                    model: models.OrderItem,
                    include: [
                        {
                            model: models.Product,
                            attributes: ["name", "basePrice", "mrp"],
                            include: [
                                {
                                    model: models.ProductImage,
                                    where: { isMain: true, isActive: true },
                                    attributes: ["url"],
                                    required: false, // Allow products without images
                                }
                            ]
                        }
                    ]
                },
                {
                    model: models.CouponCode, // ✅ Fetch the coupon details
                    attributes: ["code", "discountValue"]
                }
            ],
        });

        if (!order) {
            return res.send({ status: false, message: "Order not found" });
        }

        // Get shipping amount from order record
        const shipping_amount = order.shippingAmount || 0;

        // Transform response for frontend compatibility
        const response = {
            id: order.id,
            orderNumber: order.transactionId,
            invoiceNumber: order.invoiceNumber || "Not generated",
            date: order.createdAt,
            // Billing address
            firstName: order.firstName,
            lastName: order.lastName,
            companyName: order.companyName,
            gstNumber: order.gstNumber,
            email: order.email,
            phone: order.phone,
            country: order.country,
            streetAddress: order.streetAddress,
            aptSuite: order.aptSuite,
            city: order.city,
            state: order.state,
            postcode: order.postcode,
            // Shipping address
            isShippingSameAsBilling: order.isShippingSameAsBilling,
            shippingFirstName: order.shippingFirstName,
            shippingLastName: order.shippingLastName,
            shippingCompanyName: order.shippingCompanyName,
            shippingGstNumber: order.shippingGstNumber,
            shippingEmail: order.shippingEmail,
            shippingPhone: order.shippingPhone,
            shippingCountry: order.shippingCountry,
            shippingStreetAddress: order.shippingStreetAddress,
            shippingAptSuite: order.shippingAptSuite,
            shippingCity: order.shippingCity,
            shippingState: order.shippingState,
            shippingPostcode: order.shippingPostcode,
            // Order details
            paymentMethod: order.transactionId ? "Online Payment" : "COD",
            paymentStatus: order.status,
            trackingNumber: order.trackingNumber || "Updating shortly", // Tracking number logic
            subtotal: order.totalAmount - (order.discountAmount || 0) - shipping_amount,
            shipping_amount: shipping_amount,
            //tax: ((order.totalAmount - (order.discountAmount || 0)) * 0.18).toFixed(2), // 18% GST example
            total: order.totalAmount - (order.discountAmount || 0),
            coupon: order.CouponCode ? { code: order.CouponCode.code, discountAmount: order.discountAmount } : null, // ✅ Coupon details
            items: order.OrderItems.map(item => ({
                name: item.Product.name,
                image: item.Product.ProductImages?.[0]?.url || "https://via.placeholder.com/100",
                price: item.pricePerUnit,
                quantity: item.quantity,
            })),
        };

        res.send({ status: true, data: response });
    } catch (error) {
        console.error("Error fetching order details:", error);
        res.send({ status: false, message: "Internal server error" });
    }
};

exports.getOrderByInvoice = async (req, res) => {
    try {
        const { invoiceNumber } = req.query;

        if (!invoiceNumber) {
            return res.status(400).json({ status: false, message: "Invoice number is required" });
        }

        // Find the order with the specified invoice number
        const order = await models.Order.findOne({
            where: { invoiceNumber },
            include: [
                {
                    model: models.OrderItem,
                    include: [
                        {
                            model: models.Product,
                            attributes: ["name", "basePrice", "mrp"],
                            include: [
                                {
                                    model: models.ProductImage,
                                    where: { isMain: true, isActive: true },
                                    attributes: ["url"],
                                    required: false, // Allow products without images
                                }
                            ]
                        }
                    ]
                },
                {
                    model: models.CouponCode,
                    attributes: ["code", "discountValue"]
                },
                {
                    model: models.User,
                    attributes: ["name", "email"]
                }
            ],
        });

        if (!order) {
            return res.status(404).json({ 
                status: false, 
                message: "Order with that invoice number not found" 
            });
        }

        // Get shipping amount from order record
        const shipping_amount = order.shippingAmount || 0;

        // Use the same response format as getOrderDetails
        const response = {
            id: order.id,
            orderNumber: order.transactionId,
            invoiceNumber: order.invoiceNumber,
            date: order.createdAt,
            // Billing address
            firstName: order.firstName,
            lastName: order.lastName,
            companyName: order.companyName,
            gstNumber: order.gstNumber,
            email: order.email,
            phone: order.phone,
            country: order.country,
            streetAddress: order.streetAddress,
            aptSuite: order.aptSuite,
            city: order.city,
            state: order.state,
            postcode: order.postcode,
            // Shipping address
            isShippingSameAsBilling: order.isShippingSameAsBilling,
            shippingFirstName: order.shippingFirstName,
            shippingLastName: order.shippingLastName,
            shippingCompanyName: order.shippingCompanyName,
            shippingGstNumber: order.shippingGstNumber,
            shippingEmail: order.shippingEmail,
            shippingPhone: order.shippingPhone,
            shippingCountry: order.shippingCountry,
            shippingStreetAddress: order.shippingStreetAddress,
            shippingAptSuite: order.shippingAptSuite,
            shippingCity: order.shippingCity,
            shippingState: order.shippingState,
            shippingPostcode: order.shippingPostcode,
            // Order details
            paymentMethod: order.transactionId ? "Online Payment" : "COD",
            paymentStatus: order.status,
            trackingNumber: order.trackingNumber || "Updating shortly",
            subtotal: order.totalAmount - (order.discountAmount || 0) - shipping_amount,
            shipping_amount: shipping_amount,
            tax: ((order.totalAmount - (order.discountAmount || 0)) * 0.18).toFixed(2),
            total: order.totalAmount - (order.discountAmount || 0),
            coupon: order.CouponCode ? { code: order.CouponCode.code, discountAmount: order.discountAmount } : null,
            customerName: order.User ? order.User.name : `${order.firstName} ${order.lastName}`,
            customerEmail: order.User ? order.User.email : order.email,
            items: order.OrderItems.map(item => ({
                name: item.Product.name,
                image: item.Product.ProductImages?.[0]?.url || "https://via.placeholder.com/100",
                price: item.pricePerUnit,
                quantity: item.quantity,
                subtotal: item.pricePerUnit * item.quantity
            })),
        };

        res.status(200).json({ status: true, data: response });
    } catch (error) {
        console.error("Error fetching order by invoice:", error);
        res.status(500).json({ status: false, message: "Internal server error" });
    }
};


