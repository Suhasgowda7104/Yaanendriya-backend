module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        userId: { type: DataTypes.UUID, allowNull: false },
        productId: { type: DataTypes.UUID, allowNull: false },
        rating: { 
            type: DataTypes.INTEGER, 
            allowNull: false, 
            validate: { min: 1, max: 5 } // Ensures rating is between 1 and 5
        },
        comment: { type: DataTypes.TEXT, allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, defaultValue: true }
    });

    Review.associate = (models) => {
        Review.belongsTo(models.User, { foreignKey: "userId", onDelete: "CASCADE" });
        Review.belongsTo(models.Product, { foreignKey: "productId", onDelete: "CASCADE" });
    };

    return Review;
};
