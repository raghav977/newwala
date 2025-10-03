const BaseController = require("../controllers/baseController");
const ServiceLocation = require("../models/Location");
const ServiceSchedules = require("../models/Schedule");
const ServiceDocument = require("../models/ServiceDocument");
const ServiceProvider = require("../models/ServiceProvider");
const ServiceProviderServices = require("../models/ServiceProviderService");
const Service = require("../models/Services");
const { getUserRole, checkGetUserRole } = require("./userServices");
const { checkValueInModel, fieldsValidation } = require("./validationServices");

const sequelize = require("../config/db");


const addServiceProivderService = async (user, data) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      schedules,
      serviceDocuments,
      location,
      serviceId,
      rate,
      description,
      notes,
      include,
    } = data;

    // --- 1️⃣ Validations ---
    if (!description || !description.trim()) throw new Error("Description is required");
    if (!serviceId) throw new Error("Service ID is required");
    if (!rate) throw new Error("Rate is required");
    if (!location || location.length === 0) throw new Error("At least one location is required");
    if (!schedules || schedules.length === 0) throw new Error("At least one schedule is required");

    console.log("✅ Passed all validations");

    // --- 2️⃣ User role check ---
    const role = await checkGetUserRole(user);
    if (!role.includes("Service_provider") && !role.includes("Admin")) {
      throw new Error("Only service providers or admins can add services");
    }
    console.log("✅ User role is valid:", role);

    // --- 3️⃣ Service provider / admin flow ---
    let serviceProviderId = null;

    if (role.includes("Service_provider")) {
      const serviceProvider = await ServiceProvider.findOne({
        where: { userId: user.id },
        transaction,
      });

      if (!serviceProvider) throw new Error("Service provider not found for this user");
      serviceProviderId = serviceProvider.id;

      const existingService = await ServiceProviderServices.findOne({
        where: { serviceProviderId, serviceId },
        transaction,
      });
      if (existingService) throw new Error("This service has already been added by you");

    } else if (role.includes("Admin")) {
      const existingService = await ServiceProviderServices.findOne({
        where: { serviceProviderId: null, serviceId },
        transaction,
      });
      if (existingService) throw new Error("This service has already been added by admin");
    }

    console.log("✅ Service provider ID:", serviceProviderId);

    
    const providerService = await ServiceProviderServices.create(
      {
        serviceProviderId,
        serviceId,
        description,
        rate,
        includes: Array.isArray(include) ? include : [],
        note: notes || null,
      },
      { transaction, returning: true }
    );
    if (!providerService) throw new Error("Failed to create provider service");
    console.log("✅ Provider service created:", providerService.id);

    console.log("Location data to be added:", location);
    const locationData = location.map(loc => ({
      serviceProviderServiceId: providerService.id, 
      address: loc.address || loc.name || loc,
      city: loc.city || "",
      ward: loc.ward || null,
      latitude: loc.latitude || null,
      longitude: loc.longitude || null,
    }));
    
   
    if (locationData.length > 0) {
      await ServiceLocation.bulkCreate(locationData, { transaction });
      console.log("✅ Locations created");
    }

    
    if (schedules && schedules.length > 0) {
      const scheduleData = schedules.map(sch => ({
        serviceProviderServiceId: providerService.id,
        day_of_week: sch.day_of_week,
        start_time: sch.start_time,
        end_time: sch.end_time,
      }));
      await ServiceSchedules.bulkCreate(scheduleData, { transaction });
      console.log("✅ Schedules created");
    }

    // document wala optional wala yo chai
    if (serviceDocuments && serviceDocuments.length > 0) {
      const docsData = serviceDocuments.map(doc => ({
        serviceProviderServiceId: providerService.id,
        document_path: doc.image_path,
        document_type: doc.image_type,
      }));
      await ServiceDocument.bulkCreate(docsData, { transaction });
      console.log("✅ Documents created");
    }

    
    await transaction.commit();
    console.log("✅ Service provider service created successfully:", providerService.id);

    return providerService;

  } catch (err) {
    
    await transaction.rollback();
    console.error("❌ Failed to add service provider service:", err.message, {
      stack: err.stack,
      data,
      user: user?.id,
    });
    throw new Error(err.message || "Something went wrong while adding service");
  }
};






const createService = async(name,package_enabled)=>{
    try{
        const checkService = await checkValueInModel(Service,"name",name);
        if(checkService){
            throw new Error("Service with this name already exists.");
        }
        const newService = await Service.create({name, package_enabled});
        return newService;
    }
    catch(err){
        console.log("Something went wrong in creating service:", err);
        throw err;

    }
}


const updateService = async(id, name, package_enabled)=>{
    try{
        const service = await Service.findByPk(id);
        if(!service){
            throw new Error("Service not found.");
        }
        const checkService = await Service.findOne({ where: { name } });
        console.log("THis is id of service being updated:", id);
        console.log("This is checkService id:", checkService ? checkService.id : null);
        if (checkService && Number(checkService.id) !== Number(id)) {
            throw new Error("Service with this name already exists.");
        }
        service.name = name;  
        service.package_enabled = package_enabled;
        await service.save();
        return service;
    }
    catch(err){
        console.log("Something went wrong in updating service:", err);
        throw err;
    }
}

const deleteService = async(id)=>{
    try{
        const service = await Service.findByPk(id);
        if(!service){
            throw new Error("Service not found.");
        }
        await service.destroy();
        return true;
    }
    catch(err){
        console.log("Something went wrong in deleting service:", err);
        throw err;
    }
}

const getAllServices = async()=>{
    try{
        const services = await Service.findAll();
        return services;
    }
    catch(err){
        console.log("Something went wrong in fetching services:", err);
        throw err;
    }
}




const getServiceById = async(id)=>{ 
    try{
        const service = await Service.findByPk(id);
        if(!service){
            throw new Error("Service not found.");
        }
        return service;
    }
    catch(err){
        console.log("Something went wrong in fetching service by id:", err);
        throw err;
    }
}


const getMyServices = async(user)=>{
    try{
        const serviceProvider = await ServiceProvider.findOne({where:{userId:user.id}});
        if(!serviceProvider){
            throw new Error("Service provider not found for this user.");
        }
        const myServices = await ServiceProviderServices.findAll({where:{serviceProviderId:serviceProvider.id},include:[Service,ServiceLocation,ServiceSchedules,ServiceDocument]});
        return myServices;
    }
    catch(err){
        console.log("Something went wrong in fetching my services:", err);

        throw err;
    }
}



module.exports = {
    addServiceProivderService,
    createService,
    updateService,
    deleteService,
    getAllServices,
    getServiceById,
    getMyServices
}