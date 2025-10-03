const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
const app = require("./src/app");

require("./src/config/db");
require("./src/database/relation");
require("./src/config/redis");

dotenv.config();
const PORT = process.env.PORT || 5000;

// Create raw HTTP server
const server = http.createServer(app);

// Attach socket.io to the same server
const io = new Server(server, {
  cors: {
      origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Import and initialize bid socket logic
const initBidSocket = require("./src/sockets/bidSocket");
const {setSocketInstance} = require("./src/controllers/booking.controller");
initBidSocket(io);
setSocketInstance(io);

const startServer = async () => {
  try {
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("❌ Something went wrong:", err.message);
  }
};

startServer();
