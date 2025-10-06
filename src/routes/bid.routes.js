const {authMiddleware} = require("../middleware/authMiddleware");


const {UserBookingController,getUserBids} = require("../controllers/bid.controller")

const userBookingController = new UserBookingController();
const getUserBookings = userBookingController.getUserBookings.bind(userBookingController);

const express = require("express");
const router = express.Router();


const {adminProviderMiddleware} = require("../middleware/adminProviderMiddleware");


router.get("/user",authMiddleware,getUserBookings);

// get user bids

router.get("/user/bids", authMiddleware, getUserBids);


module.exports = router;