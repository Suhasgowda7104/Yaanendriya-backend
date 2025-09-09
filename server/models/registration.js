module.exports = function (sequelize, DataTypes) {
    const Registration = sequelize.define('Registration', {
        id: {
            type: DataTypes.UUID, // Use UUID for ID (as per controller)
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4, // Auto-generate UUID
        },
        email: {  // Use lowercase for consistency
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        role_id: {  // Renamed for consistency
            type: DataTypes.UUID,
            allowNull: false,
        },
        is_Active: {  // Added since it's used in the controller
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        // created_at: {
        //     type: DataTypes.DATE,
        //     defaultValue: DataTypes.NOW,
        // },
        // updated_at: {
        //     type: DataTypes.DATE,
        //     allowNull: true,
        // }
    });

    Registration.associate = function (models) {
        Registration.belongsTo(models.Roles, {
            targetKey: "Id",
            foreignKey: "Role_Id",
            as: "Roles"
        });
    };

    return Registration;
};
