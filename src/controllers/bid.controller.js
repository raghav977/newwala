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

            return responses.success(res, "User bookings fetched successfully", bookings);
        } catch (err) {
            console.error("Error fetching user bookings:", err);
            return responses.serverError(res, "Failed to fetch user bookings.");
        }
    }
}

module.exports = UserBookingController;
