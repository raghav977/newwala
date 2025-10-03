
const sequelize = require("../config/db");

const {DataTypes} = require("sequelize");

const ServiceImages = sequelize.define("ServiceImages",{
    image_path:{
        type: DataTypes.STRING,
        allowNull: false,
    }
});

module.exports = ServiceImages;
