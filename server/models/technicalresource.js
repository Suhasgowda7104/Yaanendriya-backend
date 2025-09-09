module.exports = (sequelize, DataTypes) => {
    const TechnicalResource = sequelize.define("TechnicalResource", {
        id: { 
            type: DataTypes.UUID, 
            defaultValue: DataTypes.UUIDV4, 
            primaryKey: true 
        },
        title: { 
            type: DataTypes.STRING, 
            allowNull: false 
        },
        type: { 
            type: DataTypes.ENUM("blog", "guide", "video", "datasheet"), 
            allowNull: false 
        },
        content: { 
            type: DataTypes.TEXT 
        }, 
        imageUrl: { // ✅ Renamed from "Imageurl" to "imageUrl" for consistency
            type: DataTypes.STRING, 
            allowNull: true 
        }, 
        videoUrl: {
            type: DataTypes.STRING,
            allowNull: true,
            validate: {
                isUrl: {
                    msg: "Video URL must be a valid URL"
                }
            }
        },
        downloadUrl: {
            type: DataTypes.STRING,
            allowNull: true,
            validate: {
                isUrl: {
                    msg: "Download URL must be a valid URL"
                }
            }
        },
        resourceCategoryId: { 
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: "ResourceCategories", // ✅ Explicit reference to table name
                key: "id"
            },
            onDelete: "SET NULL" // ✅ Prevent deletion if category is removed
        }, 
        keywords: {
            type: DataTypes.STRING, 
            allowNull: true
        }, 
        isActive: { 
            type: DataTypes.BOOLEAN, 
            defaultValue: true 
        }
    }, {
        timestamps: true,
        tableName: "TechnicalResources" // ✅ Explicit table name
    });

    TechnicalResource.associate = (models) => {
        TechnicalResource.belongsTo(models.ResourceCategory, {
            foreignKey: "resourceCategoryId",
            as: "resourceCategory",
            onDelete: "SET NULL" // ✅ Prevent cascading deletion of resources
        });
    };

    return TechnicalResource;
};
