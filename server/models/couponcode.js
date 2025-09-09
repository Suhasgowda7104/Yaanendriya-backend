module.exports = (sequelize, DataTypes) => {
    const CouponCode = sequelize.define("CouponCode", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        code: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        discountType: {
            type: DataTypes.ENUM("percentage", "fixed"),
            allowNull: false
        },
        discountValue: {
            type: DataTypes.FLOAT,
            allowNull: false
        },
        minOrderAmount: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        maxUsagePerUser: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        }, // ✅ Usage limit per user
        expiryDate: {
            type: DataTypes.DATE,
            allowNull: true
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    });

    CouponCode.associate = (models) => {
        CouponCode.hasMany(models.Order, { foreignKey: "couponCodeId" }); // ✅ Orders using this coupon
        CouponCode.hasMany(models.AppliedCoupon, { foreignKey: "couponCodeId" }); // ✅ Orders using this coupon

    };

    return CouponCode;
};
