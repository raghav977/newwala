const { Sequelize, DataTypes } = require("sequelize");
const sequelize = require("../config/db");

// Import models
const User = require("../models/User");
const Role = require("../models/Role");
const Otp = require("../models/Otp");
const ServiceProvider = require("../models/ServiceProvider");
const Gharbeti = require("../models/Gharbeti");
const RoomImages = require("../models/RoomImages");
// const ServiceProviderServiceLocation = require("../models/ServiceProviderServiceLocation");



const Service = require("../models/Services");
const Subcategory = require("../models/Subcategory");
const Package = require("../models/package");

const ServiceProviderService = require("../models/ServiceProviderService");
const ServiceDocument = require("../models/ServiceDocument");
const ServiceImages = require("../models/ServiceImages");
const ServiceLocation = require("../models/Location");
const ServiceSchedules = require("../models/Schedule");

const Province = require("../models/Provinces");
const District = require("../models/Districts");
const Municipal = require("../models/Municipal");




const KycImages = require("../models/kycImages");
const Kyc = require("../models/Kyc");
const Room = require("../models/Room");

const Booking = require("../models/Booking");

const Bid = require("../models/Bid");









const UserRole = sequelize.define("UserRole", {}, { timestamps: false, tableName: "UserRole" });





User.belongsToMany(Role, { through: UserRole });
Role.belongsToMany(User, { through: UserRole });

// ===== User -> Otp (One-to-Many) =====
// User.hasMany(Otp, { foreignKey: "userId" });
// Otp.belongsTo(User, { foreignKey: "userId" });

// ===== User -> ServiceProvider (One-to-Many) =====
User.hasMany(ServiceProvider, { foreignKey: "userId" });
ServiceProvider.belongsTo(User, { foreignKey: "userId" });

// ===== User -> Gharbeti (One-to-Many) =====
User.hasMany(Gharbeti, { foreignKey: "userId" });
Gharbeti.belongsTo(User, { foreignKey: "userId" });




Service.hasMany(Subcategory, { foreignKey: "serviceId" });
Subcategory.belongsTo(Service, { foreignKey: "serviceId" });

ServiceProviderService.hasMany(Package, { foreignKey: "serviceProviderServiceId" });
Package.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });

// ===== Subcategory -> Package (One-to-Many) =====
// Subcategory.hasMany(Package, { foreignKey: "subcategoryId" });
// Package.belongsTo(Subcategory, { foreignKey: "subcategoryId" });

// ===== ServiceProvider -> ServiceProviderService (One-to-Many) =====
ServiceProvider.hasMany(ServiceProviderService, { foreignKey: "serviceProviderId" });
ServiceProviderService.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });

// ===== ServiceProviderService -> Service & Subcategory =====
ServiceProviderService.belongsTo(Service, { foreignKey: "serviceId" });
Service.hasMany(ServiceProviderService, { foreignKey: "serviceId" });

// ServiceProviderService.belongsTo(Subcategory, { foreignKey: "subcategoryId", allowNull: true });
// Subcategory.hasMany(ServiceProviderService, { foreignKey: "subcategoryId" });

// ===== ServiceProviderService -> Package (optional, if service is a package) =====
// ===== ServiceProviderService -> Documents & Images =====
ServiceProviderService.hasMany(ServiceDocument, { foreignKey: "serviceProviderServiceId" });
ServiceDocument.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });

ServiceProviderService.hasMany(ServiceImages, { foreignKey: "serviceProviderServiceId" });
ServiceImages.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });

// ===== ServiceProviderService -> Location =====
// ServiceProviderService.belongsToMany(ServiceLocation, {
//   through: ServiceProviderServiceLocation,
//   foreignKey: "serviceProviderServiceId",
// });

// ServiceLocation.belongsToMany(ServiceProviderService, {
//   through: ServiceProviderServiceLocation,
//   foreignKey: "locationId",
// });

ServiceProviderService.hasMany(ServiceLocation, { foreignKey: "serviceProviderServiceId" });
ServiceLocation.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });

// ===== ServiceProviderService -> Schedule =====
ServiceProviderService.hasMany(ServiceSchedules, { foreignKey: "serviceProviderServiceId" });
ServiceSchedules.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });

// ===== KYC -> KycImages =====
Kyc.hasMany(KycImages, { foreignKey: "kycId" });
KycImages.belongsTo(Kyc, { foreignKey: "kycId" });

// ===== User -> KYC =====
User.hasOne(Kyc, { foreignKey: "userId" });
Kyc.belongsTo(User, { foreignKey: "userId" });

Room.hasMany(RoomImages, { foreignKey: "roomId" });
RoomImages.belongsTo(Room, { foreignKey: "roomId" });

Gharbeti.hasMany(Room, { foreignKey: "gharbetiId" });
Room.belongsTo(Gharbeti, { foreignKey: "gharbetiId" });


// booking relation with bids, serviceprovider and users


Booking.belongsTo(User, { foreignKey: "userId" });
User.hasMany(Booking, { foreignKey: "userId" });

ServiceSchedules.hasMany(Booking, { foreignKey: "serviceScheduleId" });
Booking.belongsTo(ServiceSchedules, { foreignKey: "serviceScheduleId" });

Booking.belongsTo(ServiceProviderService, { foreignKey: "serviceProviderServiceId" });
ServiceProviderService.hasMany(Booking, { foreignKey: "serviceProviderServiceId" });


Booking.hasMany(Bid, { foreignKey: "bookingId" });
Bid.belongsTo(Booking, { foreignKey: "bookingId" });


Package.hasMany(Booking, { foreignKey: "packageId" });
Booking.belongsTo(Package,{foreignKey:"packageId"});


// province district and municpal relations

District.hasMany(Municipal, { foreignKey:'district_code' });
Municipal.belongsTo(District, { foreignKey:'district_code' });

// Optional: Municipal → User
User.belongsTo(Municipal, { foreignKey: 'municipal_code' });
Municipal.hasMany(User, { foreignKey: 'municipal_code' });



Province.hasMany(District, { foreignKey: 'province_code' });
District.belongsTo(Province, { foreignKey: 'province_code' });



const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connected");
    await sequelize.sync({ alter:  false});
    console.log("✅ Database synced");
  } catch (err) {
    // Log detailed error info to help track down which SQL/index failed
    console.error("❌ Database sync error:", err && err.message ? err.message : err);
    if (err && err.stack) console.error(err.stack);
    // Sequelize wraps DB errors in err.original or err.parent depending on version
    if (err && (err.original || err.parent)) {
      const orig = err.original || err.parent;
      console.error('DB error details:', orig);
      if (orig.sql) console.error('Failed SQL:', orig.sql);
    }
  }
};

syncDatabase();

module.exports = {
  sequelize,
  User,
  Role,
  Otp,
  ServiceProvider,
  Gharbeti,
  RoomImages,
  Service,
  Subcategory,
  Package,
  ServiceProviderService,
  ServiceDocument,
  ServiceImages,
  ServiceLocation,
  ServiceSchedules,
  Kyc,
  KycImages,
};