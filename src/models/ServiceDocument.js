const sequelize = require("../config/db")

const {DataTypes} = require("sequelize");

const ServiceDocument = sequelize.define("ServiceDocument",{
    document_path:{
        type: DataTypes.STRING,
        allowNull: false,
    },
    document_type:{
        type:DataTypes.STRING,
        allowNull:false,
    }
});


module.exports = ServiceDocument;
