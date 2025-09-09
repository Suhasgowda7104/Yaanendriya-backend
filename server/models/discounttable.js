module.exports = (sequelize, DataTypes) => {
  const DiscountTable = sequelize.define("DiscountTable", {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false }, // Discount name
    type: { type: DataTypes.ENUM("percentage", "fixed"), allowNull: false }, // Discount type
    value: { type: DataTypes.FLOAT, allowNull: false }, // Discount amount (either % or fixed)
    minQuantity: { type: DataTypes.INTEGER, allowNull: false }, // Minimum quantity required for discount
    maxQuantity: { type: DataTypes.INTEGER, allowNull: true }, // Maximum quantity (null means no upper limit)
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true }, // Active status
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
    }, // Optional - Apply discount to a specific product
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
    }, // Optional - Apply discount to a category
    createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
  });

  // Associations
  DiscountTable.associate = (models) => {
    DiscountTable.belongsTo(models.Product, { foreignKey: "productId", onDelete: "CASCADE" });
    DiscountTable.belongsTo(models.Category, { foreignKey: "categoryId", onDelete: "CASCADE" });
  }
  return DiscountTable;

};