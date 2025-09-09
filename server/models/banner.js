module.exports = (sequelize, DataTypes) => {
const Banner = sequelize.define("Banner", {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    imageUrl: { type: DataTypes.STRING, allowNull: false }, 
    title: { type: DataTypes.STRING, allowNull: true }, 
    description: { type: DataTypes.TEXT, allowNull: true }, 
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true }, // To enable/disable the banner
    order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // Sorting order
    isBaseImage: { type: DataTypes.BOOLEAN, defaultValue: false } // To enable/disable the banner
  });
  return Banner;
};