module.exports = (sequelize, DataTypes) => {
    const ResourceCategory = sequelize.define("ResourceCategory", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        }
    }, {
        timestamps: true,
    });

    ResourceCategory.associate = (models) => {
        ResourceCategory.hasMany(models.TechnicalResource, {
            foreignKey: "resourceCategoryId",
            as: "resourceCategory",
            onDelete: "CASCADE"
        });
    };

    return ResourceCategory;
};
