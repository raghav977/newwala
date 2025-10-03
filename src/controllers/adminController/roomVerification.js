
const { Op } = require("sequelize");
const Room = require("../../models/Room");
const Gharbeti = require("../../models/Gharbeti");
const RoomImages = require("../../models/RoomImages");
const responses = require("../../http/response");

class RoomVerificationController {
  constructor() {}

  // 🔹 List rooms with optional status filter
  async list(req, res) {
    try {
      const { status, limit = 10, offset = 0 } = req.query;

      const where = {};
      if (status) where.status = status;

      const rooms = await Room.findAndCountAll({
        where,
        include: [
          {
            model: Gharbeti,
            attributes: ["id", "is_verified"]
          },
          {
            model: RoomImages,
           
            attributes: ["id", "image_path"]
          }
        ],
        order: [["createdAt", "DESC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      console.log("This is rooms",rooms);

      const results = rooms.rows.map(room => ({
  serviceId: room.id,
  serviceName: room.name,
  description: room.description,
  documentUrls: room.RoomImages?.map(d => d.image_path) || [], 
  serviceProviderName: room.serviceProvider?.name || "N/A",
  category: room.category || "N/A",
  status: room.status,
  reapplied: !!room.reapplied,
  providerVerified: !!room.providerVerified,
  rejectionReason: room.rejection_reason || null
}));


      return res.json({
        total: rooms.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        results
      });

    } catch (err) {
      console.error("Error fetching rooms:", err);
      return responses.serverError(res, {}, err.message);
    }
  }

  // 🔹 Approve Room
  async approveRoom(req, res) {
    try {
      const room = await Room.findByPk(req.params.id);
      if (!room) return responses.notFound(res, "Room not found.");

      room.status = "approved";
      await room.save();

      return res.json({ room, message: "Room approved successfully." });
    } catch (err) {
      console.error("Error approving room:", err);
      return responses.serverError(res, {}, err.message);
    }
  }

  // 🔹 Reject Room
  async rejectRoom(req, res) {
    try {
      const room = await Room.findByPk(req.params.id);
      if (!room) return responses.notFound(res, "Room not found.");
      const { rejection_reason } = req.body;
      if (!rejection_reason) {
        return responses.badRequest(res, "Rejection reason is required.");
      }
      room.status = "rejected";
      room.rejection_reason = rejection_reason;
      await room.save();
      return res.json({ room, message: "Room rejected successfully." });
    } catch (err) {
      console.error("Error rejecting room:", err);
      return responses.serverError(res, {}, err.message);
    }
  }
}

module.exports = RoomVerificationController;
