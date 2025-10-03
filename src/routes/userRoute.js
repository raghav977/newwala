
const {requestOtpForRegistration,verifyOtpForRegistration,registerUser,loginUser,registerAdmin, getUserProfile, aboutGharbeti, aboutServiceProvider, logoutUser, forgetPassword, resetPassword} = require("../controllers/userController");
const { authMiddleware } = require("../middleware/authMiddleware");
const router = require("express").Router();
router.post("/request-otp", requestOtpForRegistration);
router.post("/verify-otp", verifyOtpForRegistration);
router.post("/register", registerUser);

router.post("/login", loginUser);

// logout
router.post("/logout", authMiddleware, logoutUser);


// register-admin
router.post("/register-admin", registerAdmin)

router.post("/forget-password",forgetPassword)

router.post("/reset-password",resetPassword)


// get user profile

router.get("/profile",authMiddleware,getUserProfile);

// about gharbeti
router.get("/about/gharbeti",authMiddleware,aboutGharbeti);
router.get("/about/service-provider",authMiddleware,aboutServiceProvider);

module.exports = router;