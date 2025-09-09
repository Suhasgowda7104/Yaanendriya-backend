module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("User", {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        mobile: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: true,
            validate: {
                // Simple mobile number validation (can be adjusted for specific country formats)
                is: {
                    args: /^[0-9]{10,15}$/,
                    msg: "Mobile number should be between 10 and 15 digits"
                }
            }
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                isEmail: {
                    msg: "Email address must be valid"
                }
            }
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        role: { type: DataTypes.ENUM("buyer", "seller", "admin"), allowNull: false },
    }, {
    });

    User.associate = (models) => {
        User.hasMany(models.CartItem, {
            foreignKey: "userId",
            onDelete: "CASCADE"
        });

        User.hasMany(models.Order, {
            foreignKey: "userId",
            onDelete: "CASCADE"
        });
        User.hasMany(models.Review, {
            foreignKey: "userId",
            onDelete: "CASCADE"
        });
        User.hasMany(models.Wishlist, {
            foreignKey: "userId",
            onDelete: "CASCADE"
        });
        User.hasMany(models.RazorpayHistory, {
            foreignKey: "userId",
            onDelete: "CASCADE"
        });
        // In User model
        User.hasMany(models.Address, {
            foreignKey: 'userId',
            as: 'addresses'
        });

        User.hasMany(models.AppliedCoupon, {
            foreignKey: 'userId',
            as: 'appliedcoupon'
        });
    };

    return User;
};
