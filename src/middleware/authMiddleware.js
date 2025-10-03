const responses = require("../http/response");
const tokenService = require("../services/tokenService");
const userServices = require("../services/userServices");
const client = require("../config/redis"); // Import your Redis client

const authMiddleware = async (req, res, next) => {
    // console.log("Auth Middleware cookies, yo chai mero", req.cookies);
    const token = req.cookies?.token;
    // console.log("Auth Middleware - Token:", token);

    if (!token) {
        return responses.unauthorized(res, "No token provided. Please log in.");
    }

    try {
        // -----------------------------
        // 1. Check if token is blacklisted
        // -----------------------------
        const isBlacklisted = await tokenService.isTokenBlacklisted(token);
        if (isBlacklisted === "blacklisted") {
            return responses.unauthorized(res, {}, "Token has been revoked. Please log in again.");
        }

        // -----------------------------
        // 2. Verify token
        // -----------------------------
        const decoded = await tokenService.verifyToken(token);
        if (!decoded) {
            return responses.unauthorized(res, {}, "Invalid or expired token. Please log in again.");
        }

        
        const user = await userServices.getUserById(decoded.id);
        if (!user) {
            return responses.notFound(res, {}, "User not found. Please register.");
        }

        req.user = user;
        req.roles = decoded.roles || [];
        next();

    } catch (error) {
        console.error("Error in authMiddleware:", error);
        return responses.serverError(res, {}, "An error occurred while processing your request.");
    }
}

module.exports = { authMiddleware };
