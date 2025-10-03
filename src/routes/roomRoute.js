const express = require("express");

const upload = require("../middleware/fileMiddle");

const roomImage = require("../middleware/roomImage");

const router = express.Router();

const {authMiddleware}= require("../middleware/authMiddleware");

const GharbetiRoomController = require("../controllers/gharbetiRoomController");

router.post("/create", authMiddleware, roomImage, GharbetiRoomController.create.bind(GharbetiRoomController));

router.put("/update/:id", authMiddleware, roomImage, GharbetiRoomController.update.bind(GharbetiRoomController));

router.delete("/delete/:id", authMiddleware, GharbetiRoomController.delete.bind(GharbetiRoomController));


module.exports = router;