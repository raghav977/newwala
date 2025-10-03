const express = require("express");

const router = express.Router();

const {getAllUsers} = require("../../controllers/userController");
const { adminMiddleware } = require("../../middleware/adminMiddleware");
const { authMiddleware } = require("../../middleware/authMiddleware");




router.get("/all",authMiddleware,adminMiddleware, getAllUsers);


router.get("/profile",authMiddleware,)

module.exports = router;