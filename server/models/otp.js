module.exports = function (sequelize, DataTypes) {
    const OTP = sequelize.define('otp', {
        // Model attributes are defined here
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4
        },
        mobile: {
            type: DataTypes.STRING(25),
        },
        email: {
            type: DataTypes.STRING(50),
        },
        otp: {
            type: DataTypes.STRING(25),
            allowNull: false
        },
        otp_type: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        is_validated: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    });
    return OTP;
}
 
 