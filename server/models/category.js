// Category Model
module.exports = (sequelize, DataTypes) => {
    const Category = sequelize.define("Category", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING, allowNull: false, unique: true },
        description: { type: DataTypes.TEXT },
        parentId: {
            type: DataTypes.UUID,
            // references: { model: "Categories", key: "id" }, // For hierarchical categories
            allowNull: true
        },

        createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
        sellerStatus:{type:DataTypes.BOOLEAN,defaultValue:false},
        isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    });

    Category.associate = (models) => {
        // Category.hasMany(models.Product, { foreignKey: "subCategoryId", onDelete: "CASCADE" });
        // Category.hasMany(models.Product, { foreignKey: "parentCategoryId", onDelete: "CASCADE" });
        // Category.hasMany(models.Category, { foreignKey: "parentId", as: "Subcategories" });
        Category.hasMany(models.Product, { foreignKey: "subCategoryId", as: "SubCategoryProducts", onDelete: "CASCADE" });
        Category.hasMany(models.Product, { foreignKey: "parentCategoryId", as: "MainCategoryProducts", onDelete: "CASCADE" });
        Category.hasMany(models.Category, { foreignKey: "parentId", as: "Subcategories" });
     
        Category.hasMany(models.DiscountTable, { foreignKey: "categoryId", onDelete: "CASCADE" }); // Association with Discount
    };

    return Category;
};