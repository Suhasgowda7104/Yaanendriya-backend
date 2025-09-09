module.exports = (sequelize, DataTypes) => {
    const FAQS = sequelize.define("FAQS", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        title: {
            type: DataTypes.TEXT,
            allowNull: true
          },
          description: {
            type: DataTypes.TEXT,
            allowNull: true
          },
          image: {
            type: DataTypes.STRING, // Store image URL or path
            allowNull: true
          },
    });
        return FAQS;
    };
    