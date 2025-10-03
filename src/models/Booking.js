const sequelize = require("../config/db");
const { DataTypes } = require("sequelize");


const Booking = sequelize.define("Bookings",{
    status:{
        type:DataTypes.ENUM("pending","confirmed","cancelled","completed"),
        defaultValue:"pending"
    }
})


module.exports = Booking;