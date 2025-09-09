// OrderItem Model
module.exports = (sequelize, DataTypes) => {
    const InvoiceMaster = sequelize.define("InvoiceMaster", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        year: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            defaultValue: new Date().getFullYear().toString()
        },
        invoiceNumber: { type: DataTypes.INTEGER,allowNull: false,defaultValue: 1
          }
        
        
    });
    
    return InvoiceMaster;
};

