module.exports = (sequelize, DataTypes) => {
    const Order = sequelize.define("Order", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        totalAmount: {
            type: DataTypes.FLOAT,
            allowNull: false
        },
        discountAmount: {
            type: DataTypes.FLOAT,
            allowNull: true,
            defaultValue: 0.0
        }, // Discount applied using a coupon
        shippingAmount: {
            type: DataTypes.FLOAT,
            allowNull: true,
            defaultValue: 0.0
        }, // Shipping amount stored at order creation time
        couponCodeId: {
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: "CouponCodes", // References the CouponCode table
                key: "id"
            },
            onDelete: "SET NULL"
        }, // Coupon code applied in this order
        transactionId: {
            type: DataTypes.STRING,
            allowNull: true
        },
        invoiceNumber: {
            type: DataTypes.STRING,
            allowNull: true
        }, // Added invoiceNumber field to store the generated invoice number
        status: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "Pending"
        },
        trackingNumber: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: "Updating shortly"
        },
        // Billing address fields
        firstName: { type: DataTypes.STRING, allowNull: true },
        lastName: { type: DataTypes.STRING, allowNull: true },
        companyName: { type: DataTypes.STRING, allowNull: true },
        gstNumber: { type: DataTypes.STRING, allowNull: true },
        email: { type: DataTypes.STRING, allowNull: true },
        phone: { type: DataTypes.STRING, allowNull: true },
        country: { type: DataTypes.STRING, allowNull: true },
        streetAddress: { type: DataTypes.STRING, allowNull: true },
        aptSuite: { type: DataTypes.STRING, allowNull: true },
        city: { type: DataTypes.STRING, allowNull: true },
        state: { type: DataTypes.STRING, allowNull: true },
        postcode: { type: DataTypes.STRING, allowNull: true },
        // Shipping address fields
        isShippingSameAsBilling: { type: DataTypes.BOOLEAN, defaultValue: true },
        shippingFirstName: { type: DataTypes.STRING, allowNull: true },
        shippingLastName: { type: DataTypes.STRING, allowNull: true },
        shippingCompanyName: { type: DataTypes.STRING, allowNull: true },
        shippingGstNumber: { type: DataTypes.STRING, allowNull: true },
        shippingEmail: { type: DataTypes.STRING, allowNull: true },
        shippingPhone: { type: DataTypes.STRING, allowNull: true },
        shippingCountry: { type: DataTypes.STRING, allowNull: true },
        shippingStreetAddress: { type: DataTypes.STRING, allowNull: true },
        shippingAptSuite: { type: DataTypes.STRING, allowNull: true },
        shippingCity: { type: DataTypes.STRING, allowNull: true },
        shippingState: { type: DataTypes.STRING, allowNull: true },
        shippingPostcode: { type: DataTypes.STRING, allowNull: true },
        createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
    });

    Order.associate = (models) => {
        Order.belongsTo(models.User, { foreignKey: "userId" });
        Order.hasMany(models.OrderItem, { foreignKey: "orderId" });

        // ✅ Map Order to CouponCode using couponCodeId
        Order.belongsTo(models.CouponCode, { foreignKey: "couponCodeId", onDelete: "SET NULL" });
    };

    return Order;
};
