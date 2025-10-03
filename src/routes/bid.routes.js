const {authMiddleware} = require("../middleware/authMiddleware");


const UserBookingController = require("../controllers/bid.controller")

const userBookingController = new UserBookingController();
const getUserBookings = userBookingController.getUserBookings.bind(userBookingController);

const express = require("express");
const router = express.Router();


const {adminProviderMiddleware} = require("../middleware/adminProviderMiddleware");


router.get("/user",authMiddleware,getUserBookings);

module.exports = router;