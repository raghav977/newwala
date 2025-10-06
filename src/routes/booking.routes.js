const express = require("express");

const router = express.Router();

const {authMiddleware} = require("../middleware/authMiddleware");
const {adminProviderMiddleware} = require("../middleware/adminProviderMiddleware");

const {createBooking,ProviderBookingController, cancelBooking} = require("../controllers/booking.controller");
const { getBookingsByStatusForAdmin } = require("../controllers/adminController/booking.admin.controller");
const { adminMiddleware } = require("../middleware/adminMiddleware");

const providerBookingController = new ProviderBookingController();

const getProviderBookings = providerBookingController.providerList.bind(providerBookingController);





router.post("/create",authMiddleware,createBooking);
router.get("/provider",authMiddleware,adminProviderMiddleware,getProviderBookings);

// router.get("/user",authMiddleware, getUserBookings);

router.post("/cancel/:bookingId",authMiddleware,cancelBooking);

router.get("/getallbookings",authMiddleware,adminMiddleware,getBookingsByStatusForAdmin);


module.exports = router;