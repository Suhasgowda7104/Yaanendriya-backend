const models = require('../models');
const bcrypt = require("bcrypt");
const Common = require('../utils/common')
const jwt = require("jsonwebtoken");
const { Sequelize, literal } = require("sequelize");
const Razorpay = require('razorpay');

exports.submitCheckout = async (req, res) => {
    // Create a transaction to ensure all database operations are atomic
    const transaction = await models.sequelize.transaction();
    
    try {
        const userId = res.locals.jwtPayload.userId;

        if (!userId) {
            return res.status(400).send({ status: false, message: "User is not authenticated" });
        }

        const {
            // Billing address fields
            firstName, lastName, companyName, gstNumber, email, phone,
            country, streetAddress, aptSuite, city, state, postcode,
            // Shipping fields
            isShippingSameAsBilling,
            shippingFirstName, shippingLastName, shippingCompanyName, shippingGstNumber, 
            shippingEmail, shippingPhone, shippingCountry, shippingStreetAddress, 
            shippingAptSuite, shippingCity, shippingState, shippingPostcode,
            // Other fields
            couponCode
        } = req.body.data;

        // Validate required billing fields
        if (!firstName || !lastName || !email || !country || !streetAddress || !city || !state || !postcode) {
            await transaction.rollback();
            return res.status(400).send({ status: false, message: "Missing required billing fields" });
        }

        // Validate required shipping fields if different from billing
        if (isShippingSameAsBilling === false) {
            if (!shippingFirstName || !shippingLastName || !shippingEmail || 
                !shippingCountry || !shippingStreetAddress || !shippingCity || 
                !shippingState || !shippingPostcode) {
                await transaction.rollback();
                return res.status(400).send({ status: false, message: "Missing required shipping fields" });
            }
        }

        // Fetch user cart items
        const cartItems = await models.CartItem.findAll({
            where: { userId },
            include: [{ model: models.Product, attributes: ['id', 'name', 'basePrice'] }],
            transaction
        });

        if (!cartItems.length) {
            await transaction.rollback();
            return res.status(400).send({ status: false, message: "Cart is empty" });
        }

        // Calculate total order amount
        let totalAmount = cartItems.reduce((sum, item) => sum + (item.quantity * item.pricePerUnit), 0);
        let discountAmount = 0;
        let couponCodeId = null;

        // Fetch current shipping amount from Settings
        const settings = await models.Settings.findOne({
            where: { is_Active: true },
            attributes: ['shipping_amount'],
            transaction
        });
        
        // Get shipping amount (default to 0 if not found)
        const shippingAmount = settings && settings.shipping_amount ? parseFloat(settings.shipping_amount) : 0;

        // ✅ Apply coupon code if provided
        if (couponCode) {
            const coupon = await models.CouponCode.findOne({
                where: { code: couponCode, isActive: true },
                transaction
            });

            if (!coupon) {
                await transaction.rollback();
                return res.status(400).send({ status: false, message: "Invalid or expired coupon code" });
            }

            // ✅ Check user-wise coupon usage limit
            const userUsageCount = await models.Order.count({
                where: { userId, couponCodeId: coupon.id },
                transaction
            });

            if (userUsageCount >= coupon.maxUsagePerUser) {
                await transaction.rollback();
                return res.send({ status: false, message: "Coupon usage limit reached" });
            }

            // ✅ Validate minimum order amount
            if (coupon.minOrderAmount && totalAmount < coupon.minOrderAmount) {
                await transaction.rollback();
                return res.send({ status: false, message: `Minimum order amount for this coupon is ${coupon.minOrderAmount}` });
            }

            // ✅ Apply discount based on type (percentage or fixed amount)
            if (coupon.discountType === "percentage") {
                discountAmount = (totalAmount * coupon.discountValue) / 100;  // Percentage discount
            } else {
                discountAmount = coupon.discountValue;  // Fixed discount
            }

            totalAmount -= discountAmount; // Apply discount
            couponCodeId = coupon.id;
        }

        // Generate invoice number for this order
        let invoiceNumber = "";
        const currentYear = new Date().getFullYear().toString();
        const invoice = await models.InvoiceMaster.findOne({ where: { year: currentYear } });
        if (invoice) {
            invoiceNumber = "INV" + invoice.invoiceNumber;
            const updatedNo = invoice.invoiceNumber + 1;
            await models.InvoiceMaster.update({ invoiceNumber: updatedNo }, { where: { year: currentYear } });
        }

        // Prepare order data with billing information
        const orderData = {
            userId,
            totalAmount,
            discountAmount,
            //shippingAmount, // Store the current shipping amount with the order
            couponCodeId,
            status: "Completed",
            transactionId: (await Common.getTimestamp()).toString(),
            invoiceNumber, // Assign the generated invoice number
            // Billing address
            firstName, lastName, companyName, gstNumber, email, phone,
            country, streetAddress, aptSuite, city, state, postcode,
            // Shipping flag
            isShippingSameAsBilling
        };

        // Add shipping address if different from billing
        if (isShippingSameAsBilling === false) {
            Object.assign(orderData, {
                shippingFirstName, shippingLastName, shippingCompanyName, shippingGstNumber,
                shippingEmail, shippingPhone, shippingCountry, shippingStreetAddress,
                shippingAptSuite, shippingCity, shippingState, shippingPostcode
            });
        } else {
            // Copy billing address to shipping fields
            Object.assign(orderData, {
                shippingFirstName: firstName,
                shippingLastName: lastName,
                shippingCompanyName: companyName,
                shippingGstNumber: gstNumber,
                shippingEmail: email,
                shippingPhone: phone,
                shippingCountry: country,
                shippingStreetAddress: streetAddress,
                shippingAptSuite: aptSuite,
                shippingCity: city,
                shippingState: state,
                shippingPostcode: postcode
            });
        }

        // Create a new order
        const order = await models.Order.create(orderData, { transaction });

        // Move cart items to OrderItem
        const orderItems = cartItems.map(item => ({
            orderId: order.id,
            productId: item.Product.id,
            quantity: item.quantity,
            pricePerUnit: item.pricePerUnit
        }));

        await models.OrderItem.bulkCreate(orderItems, { transaction });

        // Clear cart after checkout
        await models.CartItem.destroy({
            where: { userId },
            transaction
        });

        // Commit the transaction after all operations are successful
        await transaction.commit();

        res.status(201).send({
            status: true,
            message: "Order placed successfully",
            data: {
                ...order.toJSON(),
                invoiceNumber // Ensure the invoice number is in the response
            }
        });

    } catch (error) {
        // Roll back the transaction if any error occurs
        await transaction.rollback();
        console.error("Error during checkout:", error);
        res.status(500).send({ status: false, message: "Internal Server Error" });
    }
};


exports.createOrder = async (req, res) => {
    try {
        const data = req.body.data;
        const { amount, notes } = data;

        const userId = res.locals.jwtPayload.userId;
        let order;
        switch (data.payment_type) {
            case 'razorpay':
                const razorpayKeys = await models.RazorpayMaster.findOne({ where: { is_active: true } });
                const razorpay = new Razorpay({
                    key_id: razorpayKeys.key,
                    key_secret: razorpayKeys.secret,
                });
                const orderOptions = {
                    amount: Number(amount) * 100, // Multiply by 100 to convert to paise
                    currency: 'INR',
                    receipt: `${Date.now()}`,
                    payment_capture: 1,
                    notes: { product_order: notes },
                    // Add other required fields here
                };
                order = await razorpay.orders.create(orderOptions);
                await models.RazorpayHistory.create({
                    userId,
                    status: order.status,
                    paymentOrderId: order.id,
                    gatewayResp: order,
                    orderId: data.order_id,
                    amount,
                    moduleReferenceId: data.order_id,
                    mode: 'PaymentGateway'
                });
                res.json({
                    status: true,
                    message: 'Order created successfully',
                    data: {  ...order, key: razorpayKeys.key, payment_gateway: 'razorpay' },
                });
                break;
        }

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to create order' });
    }
};



