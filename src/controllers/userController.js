
const otpServices = require("../services/otpServices");
const userServices = require("../services/userServices");
const tokenService = require("../services/tokenService");

const bcrypt = require("bcrypt")

// const sendMail = require("../utils/sendMail");
const sendEmail = require("../services/emailService");

const {checkEmailExists, fieldsValidation, checkValueInModel} = require("../services/validationServices")
const responses = require("../http/response");
const client = require("../config/redis");
const User = require("../models/User");
const Municipal = require("../models/Municipal");


// const requestOtpForRegistration = async(req,res,next)=>{
//     try{
//         const {email} = req.body;
//         if(!fieldsValidation(email)){
//             return responses.badRequest(res,{}, "Email is required");
//         }
//         const emailFound = await checkEmailExists(email);
//         if(emailFound){
//             return responses.conflict(res,{}, "Email already registered. Please login or use a different email.");
//         }
//     const otpResponse = await otpServices.createAndStoreOtp(email);
//         const formatForMessage = {
//             to: email,
//             subject: "Your OTP for registration",
//             text: `Your OTP for registration is ${otpResponse}. It is valid for 10 minutes.`
//         }
//         const emailSent = await sendEmail(formatForMessage.to, formatForMessage.subject, formatForMessage.text);
//         if(!emailSent){
//             return responses.badRequest(res,{}, "Failed to send OTP. Please try again.");
//         }
//         return responses.success(res,{otpResponse}, "OTP sent successfully to your email. Please verify to complete registration.")
//     }
//     catch(err){
//         console.error("Error in requestOtpForRegistration:", err);
//         return responses.serverError(res, {}, "An error occurred. Please try again later.");
//     }
// }

const requestOtpForRegistration = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!fieldsValidation(email)) {
      return responses.badRequest(res, {}, "Email is required");
    }

    const emailFound = await checkEmailExists(email);
    if (emailFound) {
      return responses.conflict(
        res,
        {},
        "Email already registered. Please login or use a different email."
      );
    }

    const otpResponse = await otpServices.createAndStoreOtp(email);

    
    res.status(200).json({
      success: true,
      message: "OTP generated. Check your email for verification.",
      otpResponse,
    });

    // Send email in background
    sendEmail(
      email,
      "Your OTP for registration",
      `Your OTP is ${otpResponse}. It is valid for 10 minutes.`
    ).catch((err) => console.error("Email sending failed:", err));
  } catch (err) {
    console.error("Error in requestOtpForRegistration:", err);
    return responses.serverError(res, {}, "An error occurred. Please try again later.");
  }
};


const verifyOtpForRegistration = async(req,res,next)=>{
    try{
        const {email, otp} = req.body;
        if(!otp){
            return responses.badRequest(res,{}, "OTP is required");
        }
        if(!fieldsValidation(email)){
            return responses.badRequest(res,{}, "Email is required");
        }
        const emailFound = await checkEmailExists(email);
        if(emailFound){
            return responses.conflict(res,{}, "Email already registered. Please login or use a different email.");
        }
        const user = await userServices.getUserByEmail(email);
        if(user){
            return responses.conflict(res,{}, "Email already registered. Please login or use a different email.");
        }
        const otpVerification = await otpServices.verifyOtp(email, otp);
        if(!otpVerification.valid){
            return responses.badRequest(res,{}, otpVerification.message);
        }
        return responses.success(res,{}, "OTP verified successfully. You can now proceed with registration.");
    }
    catch(err){
        console.error("Error in verifyOtpForRegistration:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const registerUser = async(req,res,next)=>{
    try{
        console.log("this is request body", req.body);
        const {name, email,username, password, municipal_code} = req.body;
        // check if that municipal_code exists in the database
        const municipalCodeExists = await checkValueInModel(Municipal, "municipal_code", municipal_code);
        if(!municipalCodeExists){
            return responses.badRequest(res,{}, "Invalid Municipal Code. Please enter a valid code.");
        }
        if(!fieldsValidation(name,username, email, password)){
            return responses.badRequest(res,{}, "Name, Email, Username, Password, and Municipal Code are required");
        }
        const emailFound = await checkEmailExists(email);
        if(emailFound){
            return responses.conflict(res,{}, "Email already registered. Please login or use a different email.");
        }
        const newUser = await userServices.createUser({name, email, username, password, municipal_code});
        const assignRole = await userServices.assignRoleToUser(newUser.id, "Service_Seeker");
        if(!newUser){
            return responses.serverError(res,{}, "Failed to create user. Please try again.");
        }
        return responses.success(res,{newUser}, "User registered successfully.");
    }
    catch(err){
        console.error("Error in registerUser:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const loginUser = async(req,res,next)=>{
    try{
        const {email, password} = req.body;
        if(!fieldsValidation(email, password)){
            return responses.badRequest(res, "Email and Password are required");
        }
        // Further login logic goes here
        const user = await userServices.getUserByEmail(email);
        if(!user){
            return responses.notFound(res, "User not found. Please register first.");
        }
        const passwordMatch = await userServices.comparePassword(password, user.password);
        if(!passwordMatch){
            return responses.unauthorized(res, "Invalid password. Please try again.");
        }
        const token = await tokenService.generateToken(user);

        if(!token){
            return responses.serverError(res,{}, "Failed to generate token. Please try again.");
        }
        
        res.cookie("token", token, {httpOnly: true, secure: false, sameSite: "Strict", maxAge: 3600000}); 
        user.password = undefined; 
        await client.del(`bl_${token}`);
        return responses.success(res,{user, token}, "Login successful.");

    } catch(err){
        console.error("Error in loginUser:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const logoutUser = async(req,res,next)=>{
    try{
        const token = req.cookies?.token;
        if(!token){
            return responses.badRequest(res, "No token provided.");
        }
        await tokenService.blackListToken(token);
        res.clearCookie("token");
        return responses.success(res, {}, "Logout successful.");
    }
    catch(err){
        console.error("Error in logoutUser:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const getUserProfile = async(req,res,next)=>{
    try{
        const userId = req.user.id;
        const user = await userServices.getUserById(userId);
         let serviceProvider = null;
    let gharbeti = null;

    try {
      serviceProvider = await userServices.getServiceProviderFromUserId(userId);
    } catch (err) {
      
      serviceProvider = null;
    }

        try {
      gharbeti = await userServices.getGharbetiFromUserId(userId);
    } catch (err) {
      
      gharbeti = null;
    }

        const gharbeti_id = gharbeti ? gharbeti.id : null;
        const service_provider_id = serviceProvider ? serviceProvider.id : null;
        if(!user){
            return responses.notFound(res,"User not found.");
        }
        user.password = undefined;
        return responses.success(res,{user, service_provider_id, gharbeti_id}, "User profile fetched successfully.");
    }
    catch(err){
        console.error("Error in getUserProfile:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
};


const updateUserProfile = async(req,res,next)=>{
    try{
        const userId = req.user.id;
        const {name, username, primary_address, secondary_address} = req.body;
        if(!fieldsValidation(name, username, primary_address, secondary_address)){
            return responses.badRequest(res,{}, "Name, Username, Primary Address, and Secondary Address are required");
        }
        const user = await userServices.getUserById(userId);
        if(!user){
            return responses.notFound(res,{}, "User not found.");
        }
        const updatedUser = await userServices.updateUser(userId, {name, username, primary_address, secondary_address});
        if(!updatedUser){
            return responses.serverError(res,{}, "Failed to update user. Please try again.");
        }
        updatedUser.password = undefined;
        return responses.success(res,{updatedUser}, "User profile updated successfully.");
    }
    catch(err){
        console.error("Error in updateUserProfile:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}


const changeUserPassword = async(req,res,next)=>{
    try{
        const userId = req.user.id;
        const {currentPassword, newPassword} = req.body;
        if(!fieldsValidation(currentPassword, newPassword)){
            return responses.badRequest(res,{}, "Current Password and New Password are required");
        }
        const user = await userServices.getUserById(userId);
        if(!user){
            return responses.notFound(res,{}, "User not found.");
        }
        const passwordMatch = await userServices.comparePassword(currentPassword, user.password);
        if(!passwordMatch){
            return responses.unauthorized(res,{}, "Current Password is incorrect");
        }
        const updatedUser = await userServices.updateUser(userId, {password: newPassword});
        if(!updatedUser){
            return responses.serverError(res,{}, "Failed to update password. Please try again.");
        }
        return responses.success(res,{}, "Password changed successfully.");
    }
    catch(err){
        console.error("Error in changeUserPassword:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}


const deleteUserAccount = async(req,res,next)=>{
    try{
        const userId = req.user.id;
        const user = await userServices.getUserById(userId);
        if(!user){
            return responses.notFound(res,{}, "User not found.");
        }
        const deleted = await userServices.deleteUser(userId);
        if(!deleted){
            return responses.serverError(res,{}, "Failed to delete user. Please try again.");
        }
        res.clearCookie("token");
        return responses.success(res,{}, "User account deleted successfully.");
    }
    catch(err){
        console.error("Error in deleteUserAccount:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const changeUserStatusBlockUnblock = async(req,res,next)=>{
    const userId = req.params.userId;
    console.log("This is userId and action", userId, req.params.action);
    const action = req.params.action;
    const user = await userServices.getUserById(userId);
    console.log("This is user in block/unblock", user);
    if(!user) throw new Error("User not found");
    if(action === "block"){
        user.is_active = false;
    }
    else if(action === "unblock"){
        user.is_active = true;
    }
    else{
        throw new Error("Invalid action");
    }
    await user.save();
    return user;
}


const getAllUsers = async(req,res,next)=>{
    const userId = req.user.id;
    const user = await userServices.getUserById(userId);
    if(!user){
        return responses.notFound(res, "User not found.");
    }
    // get user role
        // const role = await userServices.getUserRole(userId);
    const role = await userServices.getUserRole(user);
    console.log("This is role",role);
    const isAdmin = role.find(r=> r.name === "Admin");
    console.log("Is Admin:", isAdmin);
    // if role is not admin, return forbidden
    if(!isAdmin){
        return responses.forbidden(res, "Only admins can access all users.");
    }
    try{
        const users = await userServices.getAllUsers();
        return responses.success(res,{users}, "User list fetched successfully.");
    }
    catch(err){
        console.error("Error in getAllUsers:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const forgetPassword = async(req,res,next)=>{
    try{
        const {email} = req.body;
        if(!fieldsValidation(email)){
            return responses.badRequest(res,{}, "Email is required");
        }
        const user = await userServices.getUserByEmail(email);
        if(!user){
            return responses.notFound(res,{}, "Email not registered. Please sign up.");
        }
        const otpResponse = await otpServices.createAndStoreOtp(email);
        const formatForMessage = {
            to: email,
            subject: "Your OTP for password reset",
            text: `Your OTP for password reset is ${otpResponse}. It is valid for 10 minutes.`
        }
        const emailSent = await sendEmail(formatForMessage.to, formatForMessage.subject, formatForMessage.text);
        if(!emailSent){
            return responses.badRequest(res,{}, "Failed to send OTP. Please try again.");
        }
        return responses.success(res,{otpResponse}, "OTP sent successfully to your email. Please verify to reset your password.")
    }
    catch(err){
        console.error("Error in forgetPassword:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const resetPassword = async(req,res,next)=>{
    try{
        const {email, otp, newPassword} = req.body;
        if(!fieldsValidation(email, otp, newPassword)){
            return responses.badRequest(res,{}, "Email, OTP, and New Password are required");
        }
        const user = await userServices.getUserByEmail(email);
        if(!user){
            return responses.notFound(res,{}, "Email not registered. Please sign up.");
        }
        const otpVerification = await otpServices.verifyOtp(email, otp);
        if(!otpVerification.valid){
            return responses.badRequest(res,{}, otpVerification.message);
        }
        // const passwordHash = await bcrypt.hash(newPassword, 10);
        const updated = await userServices.updateUserPassword(user.id, newPassword);
        if(!updated){
            return responses.serverError(res,{}, "Failed to reset password. Please try again.");
        }
        return responses.success(res,{}, "Password reset successfully.");
    }
    catch(err){
        console.error("Error in resetPassword:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const logoutOtherSessions = async(req,res,next)=>{
    try{
        const userId = req.user.id;
        const user = await userServices.getUserById(userId);
        if(!user){
            return responses.notFound(res,{}, "User not found.");
        }
        const loggedOut = await tokenService.invalidateOtherTokens(userId, req.cookies.token);
        if(!loggedOut){
            return responses.serverError(res,{}, "Failed to logout from other sessions. Please try again.");
        }
        return responses.success(res,{}, "Logged out from other sessions successfully.");
    }
    catch(err){
        console.error("Error in logoutOtherSessions:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}


const registerAdmin = async(req,res,next)=>{
    try{
        const {name, email, password} = req.body;
        if(!fieldsValidation(name, email, password)){
            return responses.badRequest(res,{}, "Name, Email, and Password are required");
        }
        const emailFound = await checkEmailExists(email);
        if(emailFound){
            return responses.conflict(res,{}, "Email already registered. Please login or use a different email.");
        }
        const newUser = await userServices.createUser({name, email, password});
        const assignRole = await userServices.assignRoleToUser(newUser.id, "Admin");
        if(!newUser){
            return responses.serverError(res,{}, "Failed to create user. Please try again.");
        }
        return responses.success(res,{newUser}, "Admin user registered successfully.");
    }
    catch(err){
        console.error("Error in registerAdmin:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}


const aboutGharbeti = async(req,res,next)=>{
    try{
        const user = req.user.id;
        const gharbeti = await userServices.getGharbetiFromUserId(user);
        if(!gharbeti){
            return responses.notFound(res,{}, "Gharbeti profile not found.");
        }
        return responses.success(res,{gharbeti}, "Gharbeti profile fetched successfully.");
    }
    catch(err){
        console.error("Error in aboutGharbeti:", err);
        return responses.serverError(res, {}, "An error occurred. Please try again later.");
    }
}

const aboutServiceProvider = async(req,res,next)=>{
    try{
        const user = req.user.id;
        const serviceProvider = await userServices.getServiceProviderFromUserId(user);
        if(!serviceProvider){
            return responses.notFound(res,{}, "Service Provider profile not found.");
        }
        return responses.success(res,{serviceProvider}, "Service Provider profile fetched successfully.");
    }
    catch(err){
        console.error("Error in aboutServiceProvider:", err);
          return responses.serverError(res, {
        details: err.message || err,
    }, err.message || "An error occurred. Please try again later.");
    }
}


module.exports = {
    requestOtpForRegistration,
    verifyOtpForRegistration,
    registerUser,
    loginUser,
    logoutUser,
    getUserProfile,
    updateUserProfile,
    changeUserPassword,
    deleteUserAccount,
    getAllUsers,
    forgetPassword,
    resetPassword,
    logoutOtherSessions,
    registerAdmin,
    aboutGharbeti,
    aboutServiceProvider,
    changeUserStatusBlockUnblock
}