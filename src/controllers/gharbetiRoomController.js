const responses = require("../http/response");
const Gharbeti = require("../models/Gharbeti");
// import Gharbeti from "../models/Gharbeti";
const Room = require("../models/Room");
const RoomImages = require("../models/RoomImages");

const BaseController = require("./baseController");

class GharbetiRoomController extends BaseController {
  constructor() {
    super(Room, {
      searchFields: ["name", "location", "price", "note"],
      filterFields: ["availability_status"],
      defaultLimit: 10,
      defaultOrder: [["createdAt", "DESC"]],
    });
  }

  // 🔹 Create with room images
  async create(req, res) {
    console.log("Request files:", req.files);
    try {
      const user = req.user;
      console.log("This is user",user);
      const gharbeti = await Gharbeti.findOne({ where: { userId: user.id } });
      if (!gharbeti) return responses.notFound(res, "Gharbeti profile not found.");

      console.log("This is request body:", req.body);

      const { name, location, price, description, availability_status, note } = req.body;
      if (!name || !location || !price)
        return responses.badRequest(res, "Name, location, and price are required fields.");

      console.log("gharbetiid is:", gharbeti.id);
      console.log("name is :", name);
        console.log("location is :", location);
        console.log("price is :", price);
        console.log("description is :", description);
        console.log("availability_status is :", availability_status);
        console.log("note is :", note);
      // create room

      const duplicateRoom = await Room.findOne({
  where: { name, location, gharbetiId: gharbeti.id },
});

if (duplicateRoom) {
  return responses.badRequest(res, "A room with the same name and location already exists.");
}

      const room = await Room.create({
        gharbetiId: gharbeti.id,
        name,
        location,
        price,
        description,
        availability_status,
        note,
      });

      console.log("Room created?",room);

      // handle uploaded images
      if (req.files && req.files.length > 0) {
        const imagesData = req.files.map((file) => ({
          roomId: room.id,
          image_path: `/uploads/rooms/${file.filename}`,
        }));
        await RoomImages.bulkCreate(imagesData);
      }

      // include images in response
      const roomWithImages = await Room.findByPk(room.id, {
        include: [{ model: RoomImages,attributes: ["id", "image_path"] }],
      });

      return res.status(201).json({ room: roomWithImages, message: "Room created successfully" });
    } catch (err) {
      console.error("Error in create room:", err);
      return responses.serverError(res, err.message);
    }
  }

  // 🔹 Retrieve a single room with images
  async retrieve(req, res) {
    try {
      const room = await Room.findByPk(req.params.id, {
        include: [{ model: RoomImages, attributes: ["id", "image_path"] }],
      });
      if (!room) return responses.notFound(res, "Room not found.");
      return res.json(room);
    } catch (err) {
      console.error("Error fetching room:", err);
      return responses.serverError(res, {}, err.message);
    }
  }

  // 🔹 Update room + optionally add new images
  async update(req, res) {
    try {
      const room = await Room.findByPk(req.params.id);
      if (!room) return responses.notFound(res, "Room not found.");

      await room.update(req.body);

      if (req.files && req.files.length > 0) {
        const imagesData = req.files.map((file) => ({
          roomId: room.id,
          image_path: `/uploads/rooms/${file.filename}`,
        }));
        await RoomImages.bulkCreate(imagesData);
      }

      const updatedRoom = await Room.findByPk(room.id, {
        include: [{ model: RoomImages, attributes: ["id", "image_path"] }],
      });

      return res.json(updatedRoom);
    } catch (err) {
      console.error("Error updating room:", err);
      return responses.serverError(res, {}, err.message);
    }
  }

  
  async delete(req, res) {
    try {
      const room = await Room.findByPk(req.params.id);
      if (!room) return responses.notFound(res, "Room not found.");

      // delete images first
      await RoomImages.destroy({ where: { roomId: room.id } });

      // delete room
      await room.destroy();

      return res.status(204).json({
        message: "Room and associated images deleted successfully",
      });
    } catch (err) {
      console.error("Error deleting room:", err);
      return responses.serverError(res, {}, err.message);
    }
  }
}

module.exports = new GharbetiRoomController();
