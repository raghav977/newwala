const BaseController = require("./baseController");


const responses = require("../http/response");

const {Op} = require("sequelize");
const ServiceProviderServices = require("../models/ServiceProviderService");
const ServiceSchedules = require("../models/Schedule");
const ServiceLocation = require("../models/Location");
const ServiceDocument = require("../models/ServiceDocument");
const ServiceImages = require("../models/ServiceImages");
const Package = require("../models/package");
const { getServiceProviderFromUserId } = require("../services/userServices");
const Service = require("../models/Services");

class ServiceProviderServiceController extends BaseController{
    constructor(){
        super(ServiceProviderServices),{
            searchFields:["description"],
            filterFields:["status"],
            defaultLimit:2,

        }

    }

    // fetchserviceprovideronlytitle,rate,description,status,createdat,updatedat,location,id

  async listOnlySpecificFields(req, res) {
    console.log("Inside listOnlySpecificFields method");
    try {
        console.log("Query parameters received:", req.query);
        const { search, filter, page, limit, orderBy, orderDirection } = req.query;

        const whereClause = {};
        if (search) {
            whereClause[Op.or] = this.searchFields.map(field => ({
                [field]: { [Op.iLike]: `%${search}%` }
            }));
        }

        console.log("Filter received:", filter);
        if (filter) {
            const filterObj = JSON.parse(filter);
            Object.keys(filterObj).forEach(key => {
                if (this.filterFields.includes(key)) {
                    whereClause[key] = filterObj[key];
                }
            });
        }

        const offset = page && limit ? (parseInt(page) - 1) * parseInt(limit) : 0;
        const finalLimit = limit ? parseInt(limit) : this.defaultLimit;
        const order = orderBy && orderDirection ? [[orderBy, orderDirection.toUpperCase()]] : [["createdAt", "DESC"]];

        const { count, rows } = await this.model.findAndCountAll({
    where: whereClause,
    limit: finalLimit,
    offset: offset,
    order: order,
    attributes: ["id", "rate", "status", "createdAt", "updatedAt"],
    include: [
        {
            model: Service,
            attributes: ["name", "package_enabled"],
        },
        {
            model: ServiceLocation,
            attributes: ["id", "address", "city", "ward", "latitude", "longitude"]
        },
        {
          model:ServiceImages,
          attributes:["image_path"]


        }
        
    ]
});

        // Return in summary format
        return responses.success(res, {
            total: count,
            limit: finalLimit,
            offset: offset,
            results: rows
        }, "Service providers fetched successfully");

    } catch (err) {
        console.error("Error in listing service providers:", err);
        return responses.serverError(res, "An error occurred while fetching service providers.");
    }
}



    async retrieve(req,res){
        try{
            const service = await ServiceProviderServices.findOne({
                where:{id:req.params.id},
                attributes:["id",
          "rate",
          "description",
          "status",
          "rejected_reason",
          "createdAt",
          "updatedAt",],
          include:[{
            model:ServiceSchedules,
            attributes: ["id", "day_of_week", "start_time", "end_time"],
            },{
                model:ServiceLocation,
                attributes: ["id", "address", "city", "ward", "latitude", "longitude"],
            },
            {
                model:ServiceDocument,
                attributes: ["id", "document_path", "document_type"],

            },
            {
                model:ServiceImages,
                attributes: ["id", "image_path"],
            },
            {
                model:Package,
                attributes: ["id", "name", "price", "description"],

            }
        ]
            })

            if(!service){
                return responses.notFound(res,{}, "Service not found");
            }
            return responses.success(res,{service}, "Service retrieved successfully");
        }
        catch(err){
            console.error("Error in retrieving service:", err);
            return responses.serverError(res,{}, "An error occurred while retrieving the service.");
        }
    }

    async uploadImages(req, res) {
      console.log("Files received for upload:", req.files);
  try {
    if (!req.files || req.files.length === 0) {
        console.error("No files uploaded");
      return responses.badRequest(res, {}, "No files uploaded");
    }

    const service = await ServiceProviderServices.findOne({
      where: { id: req.params.id },
    });

    if (!service) {
        console.log("Service not found with id:", req.params.id);
      return responses.notFound(res, "Service not found");
    }

    const serviceProvider = await getServiceProviderFromUserId(req.user.id);

    if (!serviceProvider) {
        console.log("Service provider not found for user id:", req.user.id);
      return responses.notFound(res, "Service provider not found");
    }

    if (service.serviceProviderId !== serviceProvider.id) {
        console.log("Your serviceprovider id is ",serviceProvider.id);
        console.log("Service provider id from service is ",service.serviceProviderId);
      return responses.unauthorized(res, "You are not authorized to upload images for this service");
    }

    // Save all uploaded files
    const newImages = await Promise.all(
      req.files.map((file) =>
        ServiceImages.create({
          serviceProviderServiceId: service.id,
          image_path: file.path,
        })
      )
    );
        

    return responses.success(res, { images: newImages }, "Images uploaded successfully");
  } catch (err) {
    console.error("Error in uploading images:", err);
    return responses.serverError(res, {}, "An error occurred while uploading the images.");
  }
}

}


// fetchserviceprovideronlytitle,rate,description,status,createdat,updatedat,location,id




module.exports = ServiceProviderServiceController;