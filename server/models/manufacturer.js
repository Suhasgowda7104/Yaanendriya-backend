module.exports = (sequelize, DataTypes) => {
  const Manufacturer = sequelize.define("Manufacturer", {
    id: { 
      type: DataTypes.UUID, 
      defaultValue: DataTypes.UUIDV4, 
      primaryKey: true 
    },
    name: { 
      type: DataTypes.STRING, 
      allowNull: false, 
      unique: true 
    },
    image: { 
      type: DataTypes.STRING // URL to manufacturer's logo/image
    },
    createdBy:{type:DataTypes.STRING,defaultValue:null},
        updatedBy:{type:DataTypes.STRING,defaultValue:null},
    description: { 
      type: DataTypes.TEXT, 
      allowNull: false 
    }
  }, {
    timestamps: true, // Adds createdAt and updatedAt columns
  });

  Manufacturer.associate = (models) => {
    Manufacturer.hasMany(models.Product, { 
      foreignKey: "manufacturerId", 
      onDelete: "CASCADE",
      as: "products", 
    });
  };

  return Manufacturer;
};
