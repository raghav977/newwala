

const sequelize = require("../config/db");

const {DataTypes} = require("sequelize");

const Room = sequelize.define("Room",{
    id:{
        type:DataTypes.INTEGER,
        primaryKey:true,
        autoIncrement:true
    },
    name:{
        type:DataTypes.STRING,
        allowNull:false
    },
    location:{
        type:DataTypes.STRING,
        allowNull:false
    },
    price:{
        type:DataTypes.FLOAT,
        allowNull:false
    },
    description:{
        type:DataTypes.TEXT,
        allowNull:true
    },
    availability_status:{
        type:DataTypes.BOOLEAN,
        defaultValue:true
    },
    note:{
        type:DataTypes.TEXT,
        allowNull:true
    },
    status:{
        type:DataTypes.ENUM("pending","approved","rejected"),  
        defaultValue:"pending"
    },
    rejection_reason:{
        type:DataTypes.TEXT,
        allowNull:true
    }
},{
    timestamps:true,
    indexes:[
        {
            unique:true,
            fields:["name","location"]
        }
    ]
});     
    
module.exports = Room;