const Bid = require("../../models/Bid");
const Booking = require("../../models/Booking");
const User = require("../../models/User");
const ServiceSchedules = require("../../models/Schedule");
const Package = require("../../models/package");
const ServiceProviderServices = require("../../models/ServiceProviderService");
const Service = require("../../models/Services");
const ServiceProvider = require("../../models/ServiceProvider");

const getAcceptedBidsForAdmin = async (req, res) => {
  try {
    const acceptedBids = await Bid.findAll({
      where: { status: "accepted" },
      include: [
        {
          model: Booking,
          attributes: ["id", "status", "createdAt", "serviceScheduleId", "serviceProviderServiceId", "packageId"],
          include: [
            {
              model: User,
              attributes: ["id", "name", "email", "phone_number"]
            },
            {
              model: ServiceSchedules,
              attributes: ["id", "day_of_week", "start_time", "end_time"]
            },
            {
              model: Package,
              attributes: ["id", "name", "price"]
            },
            {
              model: ServiceProviderServices,
              attributes: ["id", "serviceProviderId"],
              include: [
                {
                  model: User, // the service provider's user info
                  attributes: ["id", "name", "email", "phone_number"]
                },
                {
                  model: Service,
                  attributes: ["id", "name"]
                }
              ]
            }
          ]
        },
        {
          model: User,
          attributes: ["id", "name", "email", "phone_number"] // who placed the bid
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    res.json({
      status: "success",
      code: 200,
      message: "Accepted bids with full details fetched",
      data: acceptedBids
    });
  } catch (err) {
    console.error("this is err",err);
    res.status(500).json({ status: "error", message: "Failed to fetch accepted bids" });
  }
};


/**
 * GET bookings for admin filtered by status query param.
 * Query: ?status=confirmed (or comma-separated statuses)
 * Response: array of objects { name, service, confirmed_money, schedule, serviceprovider, package }
 */
const getBookingsByStatusForAdmin = async (req, res) => {
  try {
    const statusQuery = req.query.status;
    const statusFilter = statusQuery ? statusQuery.split(",").map(s => s.trim().toLowerCase()) : null;

    const where = {};
    if (statusFilter) {
      // Booking model stores lowercase enum values
      where.status = statusFilter;
    }

    const bookings = await Booking.findAll({
      where,
      attributes: ["id", "status", "serviceScheduleId", "serviceProviderServiceId", "packageId", "createdAt"],
      include: [
          { model: User, attributes: ["id", "name", "email"] },
        { model: ServiceSchedules, attributes: ["id", "day_of_week", "start_time", "end_time"] },
        {
          model: Package,
          attributes: ["id", "name"],
        },
          // include accepted bid (if any) so admin can see confirmed bid amount
          { model: Bid, attributes: ["id", "bidAmount", "status"], where: { status: "accepted" }, required: false },
        {
          model: ServiceProviderServices,
          attributes: ["id", "serviceProviderId"],
          include: [
              { model: ServiceProvider, attributes: ["id", "userId"], include: { model: User, attributes: ["id", "name", "email"] } },
            { model: Service, attributes: ["id", "name"] },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    // Map to minimal shape requested by admin
    const results = bookings.map(b => {
      const user = b.User;
      const schedule = b.ServiceSchedule || b.ServiceSchedules || null;
      const pkg = b.Package || null;
      const sps = b.ServiceProviderService || b.ServiceProviderServices || null;
      const serviceProviderUser = sps && sps.ServiceProvider ? sps.ServiceProvider.User : null;
      const serviceProviderEmail = serviceProviderUser ? serviceProviderUser.email : null;
      const service = sps && sps.Service ? sps.Service : null;

      // accepted bids were included with where:{status:'accepted'} and required:false
      const acceptedBid = Array.isArray(b.Bids) && b.Bids.length > 0 ? b.Bids[0] : null;

      // confirmed money preference: package.price > acceptedBid.bidAmount > serviceProviderService.rate
      const confirmedMoney = pkg
        ? pkg.price
        : acceptedBid
        ? acceptedBid.bidAmount
        : sps
        ? sps.rate
        : null;

      return {
        id: b.id,
        name: user ? user.name : null,
        service: service ? service.name : null,
        confirmed_money: confirmedMoney,
        confirmed_bid_amount: acceptedBid ? acceptedBid.bidAmount : null,
        schedule: schedule ? `${schedule.day_of_week || ''} ${schedule.start_time || ''}-${schedule.end_time || ''}`.trim() : null,
        serviceprovider: serviceProviderUser ? serviceProviderUser.name : null,
        serviceProviderEmail: serviceProviderUser ? serviceProviderUser.email : null,
        package: pkg ? pkg.name : null,
        status: b.status,
      };
    });

    return res.json({ status: "success", code: 200, data: results });
  } catch (err) {
    console.error("Error in getBookingsByStatusForAdmin:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch bookings" });
  }
};

module.exports = { getAcceptedBidsForAdmin, getBookingsByStatusForAdmin };
