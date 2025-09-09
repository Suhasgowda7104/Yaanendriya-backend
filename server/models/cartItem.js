module.exports = (sequelize, DataTypes) => {
    const CartItem = sequelize.define("CartItem", {
        id: { 
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true 
        },
        userId: { 
            type: DataTypes.UUID, 
            allowNull: false 
        },
        productId: { 
            type: DataTypes.UUID,
            allowNull: false,
          //  references: { model: "Products", key: "id" }
        },
        quantity: { 
            type: DataTypes.INTEGER,
            allowNull: false 
        },
        pricePerUnit: { 
            type: DataTypes.FLOAT,
            allowNull: false 
        }
    }, {
        tableName: "CartItems" 
    });

    CartItem.associate = (models) => {
      
        CartItem.belongsTo(models.User, { 
            foreignKey: "userId", 
            targetKey: "id" 
        });

        CartItem.belongsTo(models.Product, {
            foreignKey: "productId"
        });
    };

    return CartItem;
};
