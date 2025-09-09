module.exports = (sequelize, DataTypes) => {
    const Partner = sequelize.define("Partner", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING, allowNull: false, unique: true },
        imageUrl: { type: DataTypes.STRING, allowNull: false }, // Stores the partner's image URL
        externalUrl: { type: DataTypes.STRING, allowNull: true }, // Stores the partner's external URL
        isActive: { type: DataTypes.BOOLEAN, defaultValue: true }, // To enable/disable the partner

    });

    return Partner;
};
