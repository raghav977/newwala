// const crypto = require('crypto');

const User = require("../models/User");

const Otp = require("../models/Otp");

// Function to generate a random OTP
const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // Generates a 6-digit OTP
}


// Function to create and store OTP

const createAndStoreOtp = async (email = null, phone_number = null) => {
    try {
        const otpCode = generateOtp();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // OTP valid for 10 minutes

        // Store OTP in the database
        await Otp.create({
            email,
            phone_number,
            Otp: otpCode,
            expiresAt,

        });

        return otpCode;
    } catch (error) {
        console.error("Error creating OTP:", error);
        throw error;
    }
};

// Function to verify OTP
const verifyOtp = async (email, otpCode) => {
    console.log("Verifying OTP for email:", email, "with code:", otpCode);
    try {
        const user = await Otp.findOne({ where: { email } });
        
        if (!user) {
            return { valid: false, message: "User not found" };
        }
        // console.log("Found user:", user);
        const otp = user.Otp;
        console.log(user.Otp==otpCode);
        console.log("Found OTP record:", otp);
        const otpRecord = await Otp.findOne({
            where: { email, Otp: otpCode },
            order: [['createdAt', 'DESC']]
        });
            console.log("Found OTP record:", otpRecord);
        if (!otpRecord) {
            return { valid: false, message: "Invalid OTP" };
        }
        if (otpRecord.attempts >= 5) {
            await user.destroy(); // Delete OTP record after max attempts
            return { valid: false, message: "Maximum attempts exceeded" };
        }
        if (new Date() > otpRecord.expiresAt) {
            await user.destroy(); // Delete OTP record after expiration
            return { valid: false, message: "OTP has expired" };
        }
        
        otpRecord.attempts += 1;
        await otpRecord.save();
        if (otpRecord.Otp == otpCode) {
            otpRecord.is_verified = true;
            await otpRecord.save();
            return { valid: true, message: "OTP is valid" };
        }
        return { valid: false, message: "Invalid OTP" };
    } catch (error) {
        console.error("Error verifying OTP:", error);
        throw error;
    }
};

module.exports = {
    createAndStoreOtp,
    verifyOtp,
    generateOtp
};