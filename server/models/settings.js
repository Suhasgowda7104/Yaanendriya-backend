module.exports = (sequelize, DataTypes) => {
    const Settings = sequelize.define("Settings", {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        header_logo: { // Logo for header/sidebar
            type: DataTypes.STRING, 
            allowNull: true
        },
        footer_logo: { // Logo for footer
            type: DataTypes.STRING,
            allowNull: true
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: true,
            validate: {
                is: {
                    args: /^[0-9]{10,15}$/,
                    msg: "Mobile number should be between 10 and 15 digits"
                }
            }
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isEmail: {
                    msg: "Email address must be valid"
                }
            }
        },
        company_name: {
            type: DataTypes.STRING,
            allowNull: true,
        },        
        contact_address:{
            type: DataTypes.TEXT,
            allowNull: true,
        },
        shipping_amount:{
            type: DataTypes.DOUBLE,
            allowNull: true,
        },
        Privacy_policy:{
            type: DataTypes.TEXT,
            allowNull: true,
        },
        Returns_Exchange:{
            type: DataTypes.TEXT,
            allowNull: true,
        },
        Terms_and_conditions:{
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_Active:{
            type:DataTypes.BOOLEAN,
            defaultValue:true,
            allowNull:false
        }
    });
    return Settings;
};
