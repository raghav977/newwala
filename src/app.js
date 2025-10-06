
const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler")
const cookieParser = require('cookie-parser');
const app = express();
const path = require("path");



// Enable CORS with credentials support
app.use(cors({
	origin: true,
	credentials: true
}));

app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use(express.json()) 


const userRoute = require("./routes/userRoute")
const kycRoute = require("./routes/kycRoute")
const adminKycRoute = require("./routes/adminRoutes/kycVerification")

const bidRoutes = require("./routes/bid.routes")
const adminUserRoute = require("./routes/adminRoutes/userRoutes")

const servicesRoute = require("./routes/servicesRoute")
const adminServiceRoute = require("./routes/adminRoutes/serviceRoutes")

const roomVerificationRoute = require("./routes/adminRoutes/roomVerification")
const packageRoute = require("./routes/packageRoute")

const roomRoute = require("./routes/roomRoute")
const serviceProviderRoute = require("./routes/serviceProviderRoute")

const bookingRoute = require("./routes/booking.routes");

app.use("/api/admin/kyc",adminKycRoute)

app.use("/api/users",userRoute)
app.use("/api/kyc",kycRoute)

app.use("/api/service-providers",serviceProviderRoute);

app.use("/api/services",servicesRoute);

app.use("/api/booking",bookingRoute);



app.use("/api/admin/service",adminServiceRoute);

app.use("/api/admin/users",adminUserRoute);

// room routes

app.use("/api/rooms",roomRoute);


// room verification routes

app.use("/api/admin/room-verification",roomVerificationRoute);


// package routes

app.use("/api/packages",packageRoute);


// bid routes

app.use("/api/bids",bidRoutes)


// Address Routes
const addressRoutes = require('./routes/address.route');
app.use('/api/address', addressRoutes);
app.use(errorHandler)








module.exports = app;