const Bid = require("../models/Bid");
const { checkValueInModel } = require("../services/validationServices");
const {bidNumberValidation} = require("../helper_functions/numberValidation");
const Booking = require("../models/Booking");
const User = require("../models/User");
const ServiceProviderServices = require("../models/ServiceProviderService");

const { Op } = require("sequelize");

const initBidSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // Join booking room
    socket.on("join-booking-room", ({ bookingId }) => {
      socket.join(`booking-${bookingId}`);
      console.log(`Socket ${socket.id} joined booking-${bookingId}`);
    });

    // Place a bid
    socket.on("place-bid", async ({ bookingId, bidAmount, userId }) => {
      if (!bookingId || !bidAmount || !userId) {
        console.log("Invalid bid data received");
        return socket.emit("error", { message: "Invalid bid data" });
      }
      try {
        console.log(`I am in place-bid and the values are: ${bookingId}, ${bidAmount}, ${userId}`);
        const booking = await checkValueInModel(Booking, "id", bookingId);
        if (!booking) return socket.emit("error", { message: "Booking not found" });
        const serviceProviderServiceId = booking.serviceProviderServiceId;
        if (!serviceProviderServiceId) return socket.emit("error", { message: "Booking is not open for bids" });

        const isValid = bidNumberValidation(bidAmount);
        if (!isValid.valid) return socket.emit("error", { message: "Invalid bid amount" });
        if (!bookingId || !bidAmount || !userId)
          return socket.emit("error", { message: "Invalid bid data" });

        // Check if any bid for this booking is already accepted
        const acceptedBid = await Bid.findOne({ where: { bookingId, status: "accepted" } });
        if (acceptedBid) {
          return socket.emit("error", { message: "Bidding is closed. A bid has already been accepted for this booking." });
        }

        const newBid = await Bid.create({
          bookingId,
          bidAmount,
          userId,
          status: "pending",
        });

        // Fetch related info: user name, service provider service name, package name if available
        const ServiceProviderServices = require("../models/ServiceProviderService");
        const Service = require("../models/Services");
        const Package = require("../models/package");

        let userName = null;
        let serviceProviderServiceName = null;
        let packageName = null;

        // Get user name
        const user = await User.findByPk(userId);
        userName = user ? (user.name || user.username || user.email) : null;

        // Get service provider service name
        if (booking.serviceProviderServiceId) {
          const sps = await ServiceProviderServices.findByPk(booking.serviceProviderServiceId);
          if (sps && sps.ServiceId) {
            const service = await Service.findByPk(sps.ServiceId);
            serviceProviderServiceName = service ? service.name : null;
          }
        }

        // Get package name if available
        if (booking.packageId) {
          const pkg = await Package.findByPk(booking.packageId);
          packageName = pkg ? pkg.name : null;
        }

        io.to(`booking-${bookingId}`).emit("new-bid", {
          ...newBid.toJSON(),
          user:{
            id: user.id,
            name: user.username || user.email || user.name,

          }
        
          
        });
        console.log("New bid placed:", newBid);
        console.log("The booking emit this data is",{
          ...newBid.toJSON(),
          user:{
            id: user.id,
            name: user.username || user.email || user.name,
          }
        });
      } catch (err) {
        console.error(err);
        socket.emit("error", { message: "Failed to place bid" });
      }
    });

    // Accept a bid
    // Accept a bid
socket.on("accept-bid", async ({ bidId, bookingId, userId }) => {
  try {
    const bid = await Bid.findOne({
  where: { id: bidId },
  include: [{ model: Booking }]  // includes the booking with userId
});
if(!bidId || !bookingId || !userId){
  console.log("Invalid data provided to accept-bid");
  return socket.emit("error", { message: "Invalid data provided" });
}

if (!bid) return socket.emit("error", { message: "Bid not found" });


if (!bid.Booking) return socket.emit("error", { message: "Associated booking not found" });
console.log("THis is bid booking",bid.Booking);
console.log("This is bid booking user id",bid.Booking.userId);
console.log("This is user id",userId);

// Prevent user from accepting their own bid (bidder = booking owner)
if (bid.Booking.userId === userId) {
  console.log("User attempted to accept their own bid.");
  return socket.emit("error", { message: "You cannot accept your own bid" });
}

    const booking = await checkValueInModel(Booking, "id", bookingId);
    console.log("This is booking",booking?true:false);
    if (!booking) return socket.emit("error", { message: "Booking not found" });

    // Prevent user from accepting their own bid
    console.log("The iser id is",userId);
    console.log("The bid user id is",bid.userId);
    if (bid.userId === userId) {
      console.log("User attempted to accept their own bid.");
      return socket.emit("error", { message: "You cannot accept your own bid." });
    }

    // ✅ Update booking status
    booking.status = "confirmed";
    console.log("This is booking after status change",booking);
    await booking.save();

    // ✅ Accept chosen bid
    bid.status = "accepted";
    await bid.save();

    // ✅ Reject all other pending bids for this booking
    await Bid.update(
      { status: "rejected" },
      { where: { bookingId, id: { [Op.ne]: bidId }, status: "pending" } }
    );

    // ✅ Fetch accepted bid with user details for UI
    const user = await User.findByPk(bid.userId);
    const acceptedBid = {
      ...bid.toJSON(),
      user: user ? { id: user.id, name: user.name || user.username || user.email } : null,
    };

    io.to(`booking-${bookingId}`).emit("bid-accepted", {
      bookingId,
      bookingStatus: booking.status,
      bid: acceptedBid,
    });
  } catch (err) {
    console.error(err);
    socket.emit("error", { message: "Failed to accept bid" });
  }
});


// Decline a bid
socket.on("decline-bid", async ({ bidId, bookingId, userId }) => {
  try {
    const bid = await checkValueInModel(Bid, "id", bidId);
    if (!bid) return socket.emit("error", { message: "Bid not found" });

    const booking = await checkValueInModel(Booking, "id", bookingId);
    if (!booking) return socket.emit("error", { message: "Booking not found" });

    // Only service provider can decline
    const ServiceProviderServices = require("../models/ServiceProviderService");
    const sps = await ServiceProviderServices.findByPk(booking.serviceProviderServiceId);
    if (!sps || sps.serviceProviderId !== userId) {
      return socket.emit("error", { message: "Only the service provider can decline bids." });
    }

    bid.status = "rejected";
    await bid.save();

    io.to(`booking-${bookingId}`).emit("bid-rejected", bid);
  } catch (err) {
    console.error(err);
    socket.emit("error", { message: "Failed to decline bid" });
  }
});

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};

module.exports = initBidSocket;
