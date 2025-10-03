const {Sequelize} = require("sequelize");

const dotenv = require("dotenv")
dotenv.config();
console.log("Connecting to MySQL with:");
console.log("DB_NAME:", process.env.DB_NAME);
console.log("DB_USERNAME:", process.env.DB_USERNAME);
console.log("DB_PASSWORD:", JSON.stringify(process.env.DB_PASSWORD)); // shows if empty string
console.log("DB_HOST:", process.env.DB_HOST);

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USERNAME,
    process.env.DB_PASSWORD,
    {
        host:process.env.DB_HOST,
        dialect:"mysql",
        logging:false
    }
)

module.exports = sequelize;