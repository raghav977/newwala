const { ServiceProviderService, ServiceLocation, ServiceSchedules, ServiceImages, Package } = require("../database/relation");
const responses = require("../http/response");
const ServiceProvider = require("../models/ServiceProvider");
const Service = require("../models/Services");
const { addServiceProivderService, getMyServices } = require("../services/servicesd");
const BaseController = require("./baseController");


const addProviderService = async(req,res,next)=>{

    const user = req.user;
    const files = req.files || {};
    const data = req.body;

    console.log("User object in addProviderService controller is:", user);
    let newServiceProviderService=null;
    try{

         newServiceProviderService = await addServiceProivderService(user,data,files);
    }
    catch(err){
        console.error("Error in addProviderService controller:", err);
        return responses.serverError(res, err.message || "An error occurred while adding the service.");
    }
    if(!newServiceProviderService){
        return responses.serverError(res, "Unable to add service");
    }
    console.log("this is the new service provider service:", newServiceProviderService);
    return responses.created(res,{newServiceProviderService}, "Service added successfully. Do you want to add packages?");
}

const getServiceCategory = async(req,res,next)=>{
    try{
        const category = await Service.findAll({
            attributes:["name","id","package_enabled"],
        })
        return responses.success(res,{category}, "Service categories fetched successfully");
    }
    catch(err){
        console.error("Error in getServiceCategory:", err);
        return responses.serverError(res, {}, "An error occurred while fetching service categories.");
    }
}


const fetchMyServices = async(req,res,next)=>{
    const user = req.user;
    try{
        const services = await getMyServices(user);
        return responses.success(res,{services}, "Services fetched successfully");
    }
    catch(err){
        console.error("Error in getMyServices controller:", err);
        return responses.serverError(res, {}, "An error occurred while fetching your services.");
    }
}


class GetService extends BaseController {
  constructor() {
    super(ServiceProviderService, {
      searchFields: ["description"], 
      filterFields: ["status", "serviceId"], 
      defaultLimit: 2,
      defaultOrder: [["createdAt", "DESC"]],
    });
  }

  
  async list(req, res) {
    try {
      const user = req.user;

      
      const serviceProvider = await ServiceProvider.findOne({
        where: { userId: user.id },
      });

      if (!serviceProvider) {
        return res.status(404).json({
          success: false,
          message:
            "Service Provider not found for this user. Please register as Service Provider.",
        });
      }

      
      const limit = parseInt(req.query.limit) || this.defaultLimit;
      const offset = parseInt(req.query.offset) || 0;
      const search = req.query.search || null;
      const ordering = req.query.ordering || null;

      
      const where = { serviceProviderId: serviceProvider.id };

      
      if (search && this.searchFields.length > 0) {
        where[Op.or] = this.searchFields.map((field) => ({
          [field]: { [Op.like]: `%${search}%` },
        }));
      }

      
      this.filterFields.forEach((field) => {
        if (req.query[field]) {
          where[field] = req.query[field];
        }
      });

      // Ordering
      let order = this.defaultOrder;
      if (ordering) {
        const orderFields = ordering.split(",");
        order = orderFields.map((field) =>
          field.startsWith("-")
            ? [field.substring(1), "DESC"]
            : [field, "ASC"]
        );
      }

      // Fetch data
      const { count, rows } = await this.model.findAndCountAll({
        where,
        limit,
        offset,
        order,
        include: [
          {
            model: Service,
            attributes: ["name", "package_enabled"],
          },
          {
            model: ServiceLocation,
            attributes: ["address"],
          },
          {
            model:ServiceImages,
            attributes: ["image_path"],

          },
          {
            model:Package,
            attributes: ["id", "name", "price", "description"],
          },
          {
            model: ServiceSchedules,
            attributes: ["day_of_week", "start_time", "end_time"],
          },
        ],
      });

      // Response
      return res.status(200).json({
        success: true,
        message: "Services fetched successfully",
        total: count,
        limit,
        offset,
        next: offset + limit < count ? offset + limit : null,
        previous: offset - limit >= 0 ? offset - limit : null,
        results: rows,
      });
    } catch (err) {
      console.error("Error fetching service provider services:", err);
      return res.status(500).json({
        success: false,
        message: process.env.NODE_ENV === "development" ? err.message : "Internal server error",
      });
    }
  }
}



const getAllServicesList = async(req,res,next)=>{
    try{
        const services = await Service.findAll({
            attributes:["id","name","package_enabled"],
            order:[["name","ASC"]]
        });
        return responses.success(res,{services}, "Services fetched successfully");
    }
    catch(err){
        console.error("Error in getAllServicesList controller:", err);
        return responses.serverError(res, {}, "An error occurred while fetching services.");
    }
}



// get services picture title, and id only for frontend display

class GetServicePictureTitle extends BaseController {
  constructor() {
    super(ServiceProviderService, {
      searchFields: ["description"], 
      filterFields: ["status", "serviceId"], 
      defaultLimit: 10,
      defaultOrder: [["createdAt", "DESC"]],
    });
  }

  async list(req, res) {
    try {
      const limit = parseInt(req.query.limit) || this.defaultLimit;
      const offset = parseInt(req.query.offset) || 0;
      const search = req.query.search || null;
      const ordering = req.query.ordering || null;

      const where = {};

      // Search
      if (search && this.searchFields.length > 0) {
        where[Op.or] = this.searchFields.map((field) => ({
          [field]: { [Op.like]: `%${search}%` },
        }));
      }

      // Filters
      this.filterFields.forEach((field) => {
        if (req.query[field]) {
          where[field] = req.query[field];
        }
      });

      // Ordering
      let order = this.defaultOrder;
      if (ordering) {
        const orderFields = ordering.split(",");
        order = orderFields.map((field) =>
          field.startsWith("-") ? [field.substring(1), "DESC"] : [field, "ASC"]
        );
      }

      // Fetch
      const { count, rows } = await this.model.findAndCountAll({
        where,
        limit,
        offset,
        order,
        include: [
          {
            model: Service,
            attributes: ["name", "package_enabled"],
          },
          {
            model: ServiceImages,
            attributes: ["image_path"],
            limit: 1, // only first image for list
          },
        ],
      });

      return res.status(200).json({
        success: true,
        message: "Services fetched successfully",
        total: count,
        limit,
        offset,
        next: offset + limit < count ? offset + limit : null,
        previous: offset - limit >= 0 ? offset - limit : null,
        results: rows,
      });
    } catch (error) {
      console.error("Error fetching service picture titles:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
}


const fetchServiceDetailById = async(req,res,next)=>{
    const serviceId = req.params.id;
    try{
        const serviceDetail = await ServiceProviderService.findOne({
            where:{id:serviceId},
            include:[
                {
                    model:Service,
                    attributes:["name","package_enabled"],
                },
                {
                    model:ServiceLocation,
                    attributes:["address","city","ward","latitude","longitude"],
                },
                {
                    model:ServiceSchedules,
                    attributes:["id","day_of_week","start_time","end_time"],
                },
                {
                    model:ServiceImages,
                    attributes:["image_path"],
                },
                {
                    model:Package,
                    attributes:["name","price","description","includes","note"],
                }
            ]
        });
        if(!serviceDetail){
            return responses.notFound(res, "Service not found");
        }
        return responses.success(res,{serviceDetail}, "Service details fetched successfully");
    }
    catch(err){
        console.error("Error in fetchServiceDetailById controller:", err);
        return responses.serverError(res, {}, "An error occurred while fetching service details.");
    }
}




module.exports = {addProviderService,getServiceCategory,fetchMyServices, GetService,getAllServicesList, GetServicePictureTitle, fetchServiceDetailById};