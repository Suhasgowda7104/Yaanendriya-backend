module.exports = function (sequelize, DataTypes) {
    const RazorMaster = sequelize.define('RazorpayMaster', {
        // Model attributes are defined here
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4
        },
        mode: {
            type: DataTypes.STRING(10),
            allowNull: false
        },
        key: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        secret: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    });
    return RazorMaster;
}

