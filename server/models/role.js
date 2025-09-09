module.exports = function (sequelize, DataTypes) {
    const Roles = sequelize.define('Roles', {
        Id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4
        },
        Role: {
            type: DataTypes.STRING(50),
        },
        Is_Active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    });
    Roles.associate = function (models) {
        Roles.hasMany(models.Registration, {
            foreignKey: 'Role_Id',
            as: 'Registration'
        });
        //     Roles.hasMany(models.AssignModulesToRoles, {
        //     foreignKey: 'RoleId',
        //     as: 'AssignModulesToRoles'
        // });
    };
    return Roles;
}
