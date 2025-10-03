const {DataTypes} = require("sequelize");

const bcrypt = require("bcrypt")

const sequelize = require("../config/db")

const User = sequelize.define('User', {
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            len: [3, 50]
        }
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    phone_number: {
        type: DataTypes.STRING,
        allowNull: true
    },
    profile_picture: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: process.env.DEFAULT_PROFILE_PIC || '/images/default-profile.jpg'
    },
    primary_address: {
        type: DataTypes.STRING
    },
    secondary_address: {
        type: DataTypes.STRING
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    name:{
        type: DataTypes.STRING,
        allowNull: true,
    }
}, {
    paranoid: true, 
    timestamps: true 
});


User.beforeCreate(async (user) => {
    if (user.password) {
        user.password = await bcrypt.hash(user.password, 10);
    }
});


User.beforeUpdate(async (user) => {
    if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 10);
    }
});


module.exports = User;
