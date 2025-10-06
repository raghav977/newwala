const express = require("express");

const router = express.Router();

const {getAllUsers, changeUserStatusBlockUnblock} = require("../../controllers/userController");
const { adminMiddleware } = require("../../middleware/adminMiddleware");
const { authMiddleware } = require("../../middleware/authMiddleware");




router.get("/all",authMiddleware,adminMiddleware, getAllUsers);


router.get("/profile",authMiddleware,)

router.post("/change-status/:userId/:action",authMiddleware,adminMiddleware,changeUserStatusBlockUnblock)


module.exports = router;