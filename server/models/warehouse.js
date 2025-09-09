module.exports = (sequelize, DataTypes) => {
    const Warehouse = sequelize.define("Warehouse", {
        id: { 
            type: DataTypes.UUID, 
            defaultValue: DataTypes.UUIDV4, 
            primaryKey: true 
        },
        name: { 
            type: DataTypes.STRING, 
            allowNull: false 
        },
        address: { 
            type: DataTypes.TEXT, 
            allowNull: false 
        },
        quantity: { 
            type: DataTypes.INTEGER, 
            allowNull: false,
            defaultValue: 0
        },
        phoneNumber: { 
            type: DataTypes.STRING, 
            allowNull: false 
        },
        email: { 
            type: DataTypes.STRING, 
            allowNull: false,
            validate: {
                isEmail: true
            }
        },
        isActive: { 
            type: DataTypes.BOOLEAN, 
            defaultValue: true 
        },
        createdBy: {
            type: DataTypes.STRING,
            defaultValue: null
        },
        updatedBy: {
            type: DataTypes.STRING,
            defaultValue: null
        }
    },
    {
        timestamps: true
    });

    Warehouse.associate = (models) => {
        // Add associations if needed
        // For example:
        // Warehouse.hasMany(models.Product, { foreignKey: "warehouseId" });
    };
    
    return Warehouse;
};