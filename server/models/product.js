module.exports = (sequelize, DataTypes) => {
    const Product = sequelize.define("Product", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING, allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: false },
        basePrice: { type: DataTypes.FLOAT, allowNull: false },
        mrp: { type: DataTypes.FLOAT, allowNull: false },
        stock: { type: DataTypes.INTEGER, allowNull: false },
        sellerId: { type: DataTypes.UUID, allowNull: false },
        parentCategoryId: { type: DataTypes.UUID, allowNull: true },
        subCategoryId: { type: DataTypes.UUID, allowNull: true },
        isFeatured: {
            type: DataTypes.BOOLEAN,
            defaultValue: false, // Default to false
        },
        isTopRated: { type: DataTypes.BOOLEAN, defaultValue: false },
        isPopular: { type: DataTypes.BOOLEAN, defaultValue: false },
        overallRating: {
            type: DataTypes.FLOAT,
            allowNull: false,
            defaultValue: 0,
            validate: { min: 0, max: 5 }
        },
        isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
        manufacturerId: { type: DataTypes.UUID, allowNull: true },
        datasheet: { type: DataTypes.STRING, allowNull: true },
        specification: { type: DataTypes.JSON, allowNull: true },
        createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
        isAdminApproved: { type: DataTypes.BOOLEAN, defaultValue: false },
    },
        {
            timestamps: true, // Ensure this is enabled
        });

    Product.associate = (models) => {
        Product.belongsTo(models.User, { foreignKey: "sellerId" });
        Product.belongsTo(models.Category, { as: "MainCategory", foreignKey: "parentCategoryId" });
        Product.belongsTo(models.Category, { as: "SubCategory", foreignKey: "subCategoryId" });
        Product.belongsTo(models.Manufacturer, { foreignKey: "manufacturerId", as: "manufacturer" });
        Product.hasMany(models.ProductImage, { foreignKey: "productId", onDelete: "CASCADE" });
        Product.hasMany(models.CartItem, { foreignKey: "productId", onDelete: "CASCADE" });
        Product.hasMany(models.OrderItem, { foreignKey: "productId", onDelete: "CASCADE" });
        Product.hasMany(models.DiscountTable, { foreignKey: "productId", onDelete: "CASCADE" });
        Product.hasMany(models.Review, { foreignKey: "productId", onDelete: "CASCADE" });
        Product.hasMany(models.Wishlist, { foreignKey: "productId", onDelete: "CASCADE" });
        // **Many-to-Many Relationship for Linked Products**
        Product.belongsToMany(models.Product, {
            through: models.LinkedProducts,
            as: "linkedProducts",
            foreignKey: "productId",
            otherKey: "linkedProductId"
        });
    };
    return Product;
};
