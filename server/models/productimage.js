module.exports = (sequelize, DataTypes) => {
    const ProductImage = sequelize.define("ProductImage", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        productId: { type: DataTypes.UUID, allowNull: false },
        url: { type: DataTypes.STRING(1000), allowNull: false }, // Image or video URL
        type: { type: DataTypes.ENUM("image", "video"), allowNull: false }, // Specify if it's an image or a video
        isMain: { type: DataTypes.BOOLEAN, defaultValue: false },
        isActive: { type: DataTypes.BOOLEAN, defaultValue: true }, // To enable/disable the image
        createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
    });
    ProductImage.associate = (models) => {
        ProductImage.belongsTo(models.Product, { foreignKey: "productId" });
    };
    return ProductImage;
};
