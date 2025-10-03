const sequelize = require("../config/db")
const { DataTypes } = require("sequelize");

const ServiceProviderServices = sequelize.define("ServiceProviderServices", {
  rate: {
    type: DataTypes.DECIMAL(10,2), // allows decimals like 4000.50
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT, // longer descriptions allowed
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM("pending", "approved", "rejected"),
    defaultValue: "pending",
  },
  rejected_reason: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  isReapplied: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  reappliedCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0, // starts at 0
  },
  includes: {
    type: DataTypes.JSON, // store as array of strings
    allowNull: true,
  },
  note: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  reappliedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: "serviceproviderservices",
  timestamps: true,
  paranoid: true, 
});

module.exports = ServiceProviderServices;
