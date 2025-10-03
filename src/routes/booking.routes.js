const express = require("express");

const router = express.Router();

const {authMiddleware} = require("../middleware/authMiddleware");
const {adminProviderMiddleware} = require("../middleware/adminProviderMiddleware");

const {createBooking,ProviderBookingController} = require("../controllers/booking.controller");

const providerBookingController = new ProviderBookingController();

const getProviderBookings = providerBookingController.providerList.bind(providerBookingController);





router.post("/create",authMiddleware,createBooking);
router.get("/provider",authMiddleware,adminProviderMiddleware,getProviderBookings);

router.get("/user",authMiddleware,)


module.exports = router;