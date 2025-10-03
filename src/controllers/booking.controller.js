const responses = require("../http/response");
const ServiceSchedules = require("../models/Schedule");
const ServiceProviderServices = require("../models/ServiceProviderService");
const Package = require("../models/package");
const { checkValueInModel } = require("../services/validationServices");
// create booking controller wala

const {bidNumberValidation} = require("../helper_functions/numberValidation");
const Booking = require("../models/Booking");
const Bid = require("../models/Bid");
const { checkServiceProviderFromUserId } = require("../services/userServices");
const sequelize = require("../config/db");
const User = require("../models/User");
const BaseController = require("./baseController");
const Service = require("../models/Services");
const { Op } = require("sequelize");


let io = null;
// setter for our socket wala

const setSocketInstance = (socketInstance)=>{
    io = socketInstance;
}


const createBooking = async(req,res,next)=>{
    const transaction = await sequelize.transaction();
    try{

      console.log("This is body",req.body);

        const user = req.user;
        const {serviceProviderServiceId,serviceScheduleId,bidAmount,packageId} = req.body;

        console.log("This is body",req.body);

    // aba validation wala haita bro

    if(!serviceScheduleId){
        return responses.badRequest(res, "Service schedule is required.");
    }

    if(!serviceProviderServiceId && !packageId){
        return responses.badRequest(res,"At least package or service is needed")
    }

    // checking if that serviceprovider service, service schedules and package is available or not

    const serviceProviderService = await checkValueInModel(ServiceProviderServices,"id",serviceProviderServiceId);
    if(!serviceProviderService){
        return responses.badRequest(res,"Service provider service not found");
    }

    const serviceSchedule = await checkValueInModel(ServiceSchedules,"id",serviceScheduleId);
    if(!serviceSchedule){
        return responses.badRequest(res,"Service schedule not found");
    }
    console.log("This is service schedule",serviceSchedule);
    if(serviceSchedule.serviceProviderServiceId !== serviceProviderServiceId){
        return responses.badRequest(res,"Service schedule does not belong to the specified service provider service.");
    }
    let package = null;
    if(packageId){
        package = await checkValueInModel(Package,"id",packageId);
        if(!package){
            return responses.badRequest(res,"Package not found");
        }
        console.log("This is package service provider service",package.serviceProviderServiceId);
        if(package.serviceProviderServiceId !== serviceProviderServiceId){
            return responses.badRequest(res,"Package does not belong to the specified service provider service.");
        }
    }

    if(bidAmount && isNaN(bidAmount)){
        return responses.badRequest(res,"Bid amount must be a valid number.");
    }

    // const numberwala = 
    if(bidAmount){
        const {valid,message} = bidNumberValidation(bidAmount);
        
        if(!valid){
            return responses.badRequest(res,message);
        }
    }
    // check if the user and the serviceprovider is same?

    // if(user.id==serviceProviderService.serviceProviderId){
    const serviceProvider = await checkServiceProviderFromUserId(user.id)

    if(serviceProvider && serviceProvider.id === serviceProviderService.serviceProviderId){
        return responses.badRequest(res,"You cannot book your own service.");
    }

    // check existing booking xa ki nai
    if(serviceProviderServiceId && !packageId){
        const existingBooking = await Booking.findOne({
            where:{
            userId:user.id,
            serviceProviderServiceId,
            status:["Pending","Accepted"]
        }
    },{transaction})

    if(existingBooking){
        await transaction.rollback();
        return responses.conflict(res,"You already have a booking for this service and schedule that is either pending or accepted.");
    }
}

    // if existing package as well then 
    if(packageId){

        const existingPackageBooking = await Booking.findOne({
        where:{
            userId:user.id,
            packageId,
            status:["Pending","Accepted"]
        }
    },{transaction})
    if(existingPackageBooking){
        await transaction.rollback();
        return responses.conflict(res,"You already have a booking for this package that is either pending or accepted.");
    }
    
    
    
    
    // }
}

    // aba chai booking lai create hanne myachis

    const newBooking = await Booking.create({
        userId:user.id,
        serviceProviderServiceId,
        serviceScheduleId,
        bidAmount: bidAmount || null,
        packageId: packageId || null,
        status: "Pending",
    },
{transaction})

    let newBid = null;

    // etti bid xa vaneeeeeeeee thok bid dyang dyang dyang
    if(bidAmount && io){
        newBid = await Bid.create({
            bookingId: newBooking.id,
            bidAmount,
            userId: user.id,
            status: "pending",
        },{transaction})

        io.to(`booking-${newBooking.id}`).emit("new-bid", {
            ...newBid.toJSON(),
            user: {
                id: user.id,
                name: user.username || user.email || user.name,
            }
        });
    }
    await transaction.commit();
    return responses.created(res, {newBooking, newBid}, "Booking created successfully.");
}
catch(err){
    await transaction.rollback();
    console.error("Error in createBooking controller:", err);
    return responses.serverError(res, "An error occurred while creating the booking.");
}
    
}



// privider pov 

const getProviderBookings = async (req, res) => {
  try {
    const provider = await checkServiceProviderFromUserId(req.user.id);
    if (!provider) return responses.forbidden(res, "Not a provider.");

    const bookings = await Booking.findAll({
      where: { serviceProviderServiceId: { [Op.ne]: null } },
      include: [
        { model: User, attributes: ["id", "name", "email"] },
        { model: ServiceSchedules},
        { model: Package },
        { model: Bid },
        { model: ServiceProviderServices,
             where: { serviceProviderId: provider.id } }
      ],
      order: [["createdAt", "DESC"]]
    });

    return responses.success(res, "Provider bookings fetched.", bookings);
  } catch (err) {
    console.error(err);
    return responses.serverError(res, "Could not fetch provider bookings.");
  }
};


class ProviderBookingController extends BaseController {
  constructor() {
    super(Booking, {
      searchFields: ["id"], 
      filterFields: ["status", "serviceProviderServiceId"],
      defaultLimit: 10,
    });
  }

  // GET /provider/bookings?status=Pending,Accepted&limit=10&offset=0
  async providerList(req, res) {
    try {
      // Check provider
      const provider = await checkServiceProviderFromUserId(req.user.id);
      if (!provider) return res.status(403).json({ error: "Not a service provider" });

      const limit = parseInt(req.query.limit) || this.defaultLimit;
      const offset = parseInt(req.query.offset) || 0;
      const statusFilter = req.query.status ? req.query.status.split(",") : null;

      // Build where clause
     const where = {};
if (req.query.serviceProviderServiceId) {
  where.serviceProviderServiceId = req.query.serviceProviderServiceId;
}
      if (statusFilter) {
        where.status = { [Op.in]: statusFilter };
      }

      // Fetch bookings with all associations
      const { count, rows } = await this.model.findAndCountAll({
        where,
        limit,
        offset,
        order: [["createdAt", "DESC"]],
        include: [
          { model: User, attributes: ["id", "name", "email"] },           // who booked
          { model: Package, attributes: ["id", "name", "price"] },        // package info
          { model: ServiceSchedules, attributes: ["id", "day_of_week", "start_time", "end_time"] }, // schedule
          { 
            model: ServiceProviderServices,
            attributes: ["id", "serviceProviderId"],
            include: { model: Service, attributes: ["id", "name"] }       // service details
          },
          { model: Bid, attributes: ["id", "bidAmount", "status", "createdAt"] } 
        ],
      });

      res.json({
        total: count,
        limit,
        offset,
        results: rows,
        next: offset + limit < count ? offset + limit : null,
        previous: offset - limit >= 0 ? offset - limit : null,
      });
    } catch (err) {
      console.error("Error in providerList:", err);
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = {createBooking,setSocketInstance,getProviderBookings,ProviderBookingController};