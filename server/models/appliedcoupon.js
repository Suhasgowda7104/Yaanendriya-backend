module.exports = (sequelize, DataTypes) => {
    const AppliedCoupon = sequelize.define("AppliedCoupon", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: "Users",
                key: "id"
            },
            onDelete: "CASCADE"
        },
        couponCodeId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: "CouponCodes",
                key: "id"
            },
            onDelete: "CASCADE"
        },
        code: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: true
        },
        discountAmount: {
            type: DataTypes.FLOAT,
            allowNull: false,
            defaultValue: 0
        },
        appliedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    });

    // Associations
    AppliedCoupon.associate = (models) => {
        AppliedCoupon.belongsTo(models.User, { foreignKey: "userId" });
        AppliedCoupon.belongsTo(models.CouponCode, { foreignKey: "couponCodeId" });
    };

    return AppliedCoupon;
};
