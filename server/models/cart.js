module.exports = (sequelize, DataTypes) => {
  const Cart = sequelize.define("Cart", {
      id: { 
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true 
      },
      userId: { 
          type: DataTypes.UUID, 
          allowNull: false 
      }
  }, {
      tableName: "Carts" 
  });

  Cart.associate = (models) => {
      Cart.belongsTo(models.User, { 
          foreignKey: "userId", 
          targetKey: "id" 
      });

      Cart.hasMany(models.CartItem, { 
          foreignKey: "cartId", 
          onDelete: "CASCADE" 
      });
  };
  return Cart;
};
