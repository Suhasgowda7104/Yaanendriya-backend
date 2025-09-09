module.exports = function (sequelize, DataTypes) {
    const RazorpayHistory = sequelize.define('RazorpayHistory', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4
        },
        userId: {
            type: DataTypes.UUID,
        },
        paymentOrderId: {
            type: DataTypes.STRING(128),
            allowNull: true
        },
        moduleReferenceId: {
            type: DataTypes.UUID,
        },
        status: {
            type: DataTypes.STRING(25),
            allowNull: true
        },
        mode: {
            type: DataTypes.STRING(25),
            allowNull: true
        },
        gatewayResp: {
            type: DataTypes.JSON,
            allowNull: true
        },
        orderId: {
            type: DataTypes.STRING(128),
            allowNull: false
        },
        amount: {
            type: DataTypes.REAL,
            allowNull: true
        }
    });
    RazorpayHistory.associate = function (models) {
        RazorpayHistory.belongsTo(models.User, {
            targetKey: "id",
            foreignKey: "userId",
            as: "User"
        });
    };
    return RazorpayHistory;
}

