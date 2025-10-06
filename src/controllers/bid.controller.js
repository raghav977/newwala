const BaseController = require("./baseController");
const Booking = require("../models/Booking");
const Bid = require("../models/Bid");
const User = require("../models/User");
const ServiceProviderServices = require("../models/ServiceProviderService");
const Package = require("../models/package");
const ServiceSchedules = require("../models/Schedule");
const Service = require("../models/Services");
const responses = require("../http/response");

class UserBookingController extends BaseController {
    constructor() {
        super(Booking, {
            searchFields: ["id"],
            filterFields: ["status", "userId"],
            defaultLimit: 10
        });
    }

    // GET /user/bookings
    async getUserBookings(req, res) {
        try {
            const userId = req.user.id; // from auth middleware

            const bookings = await Booking.findAll({
                where: { userId },
                include: [
                    // The user who made the booking
                    { model: User, attributes: ["id", "name", "email"] },

                    // All bids on this booking
                    { model: Bid, attributes: ["id", "bidAmount", "status", "createdAt"] },

                    // Extra details
                    { model: ServiceSchedules, attributes: ["id","day_of_week","start_time","end_time"] },
                    { model: Package, attributes: ["id","name","price"] },
                    { 
                        model: ServiceProviderServices, 
                        attributes: ["id","serviceProviderId"],
                        include: { model: Service, attributes: ["id","name"] }
                    }
                ],
                order: [["createdAt", "DESC"]]
            });

            console.log("Fetched bookings:", bookings);

            return responses.success(res, "User bookings fetched successfully", bookings);
        } catch (err) {
            console.error("Error fetching user bookings:", err);
            return responses.serverError(res, "Failed to fetch user bookings.");
        }
    }
}


// routes/bids.js


/**
 * GET /api/bids/user?bookingId=<id>
 * Returns all bids for a booking if the requesting user owns the booking.
 *
 * Query:
 *   - bookingId (required) : numeric id of booking
 *
 * Responses (uses your `responses` helper):
 *   - 200 success with bids array
 *   - 400 bad request if bookingId missing/invalid
 *   - 404 not found if booking not found
 *   - 401 unauthorized if req.user is not owner
 *   - 500 server error on failure
 */
const getUserBids = async (req, res) => {
  try {
    const bookingId = req.query.bookingId;
    if (!bookingId) {
      return responses.badRequest
        ? responses.badRequest(res, "bookingId query parameter is required.")
        : res.status(400).json({ success: false, message: "bookingId query parameter is required." });
    }

    // Optionally enforce numeric id
    const parsedId = Number(bookingId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return responses.badRequest
        ? responses.badRequest(res, "bookingId must be a positive integer.")
        : res.status(400).json({ success: false, message: "bookingId must be a positive integer." });
    }

    // Find booking and verify ownership
    const booking = await Booking.findByPk(parsedId);
    console.log("Fetched booking for bids:", booking);
    if (!booking) {
      return responses.notFound
        ? responses.notFound(res, "Booking not found.")
        : res.status(404).json({ success: false, message: "Booking not found." });
    }

    // Ensure only booking owner can fetch bids
    if (booking.userId !== req.user.id) {
      return responses.unauthorized
        ? responses.unauthorized(res, "You are not authorized to view bids for this booking.")
        : res.status(403).json({ success: false, message: "You are not authorized to view bids for this booking." });
    }

    // Fetch bids including bidder info
    const bids = await Bid.findAll({
      where: { bookingId: parsedId },
      attributes: ["id", "bidAmount", "status", "createdAt"],
      include: [
        {
            model: Booking, attributes: ["id", "status"],
            include: { model: User, attributes: ["id", "name", "email"] }

        }
        
      ],
      order: [["createdAt", "ASC"]]
    });

    return responses.success
      ? responses.success(res, "Bids fetched successfully.", bids)
      : res.json({ success: true, message: "Bids fetched successfully.", data: bids });
  } catch (err) {
    console.error("Error fetching bids for booking:", err);
    return responses.serverError
      ? responses.serverError(res, "Failed to fetch bids.")
      : res.status(500).json({ success: false, message: "Failed to fetch bids." });
  }
};


module.exports = {UserBookingController, getUserBids };
