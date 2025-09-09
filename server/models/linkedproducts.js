module.exports = (sequelize, DataTypes) => {
    const LinkedProducts = sequelize.define("LinkedProducts", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        productId: { type: DataTypes.UUID, allowNull: false },
        linkedProductId: { type: DataTypes.UUID, allowNull: false },
    },
        {
            timestamps: true,
        });


    return LinkedProducts;
};
