module.exports = (sequelize, DataTypes) => {
    const Address = sequelize.define("Address", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        type: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'home',
        },
        isDefault: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },
        firstName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        lastName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        companyName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        gstNumber: {
            type: DataTypes.STRING,
            allowNull: true
        },
        email: {
            type: DataTypes.STRING,
            allowNull: true
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: true
        },
        country: {
            type: DataTypes.STRING,
            allowNull: true
        },
        streetAddress: {
            type: DataTypes.STRING,
            allowNull: true
        },
        aptSuite: {
            type: DataTypes.STRING,
            allowNull: true
        },
        city: {
            type: DataTypes.STRING,
            allowNull: true
        },
        state: {
            type: DataTypes.STRING,
            allowNull: true
        },
        postcode: {
            type: DataTypes.STRING,
            allowNull: true
        }
    });

    Address.associate = (models) => {
        // Association with User model
        Address.belongsTo(models.User, {
            foreignKey: 'userId',
            onDelete: 'CASCADE' // This ensures that if a user is deleted, their addresses are also deleted
        });
    };

    return Address;
};