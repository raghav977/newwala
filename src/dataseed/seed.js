require("dotenv").config();
const sequelize = require("../config/db")
// const Role = require("../models/roleModel");
const Role = require("../models/Role")

const Service = require("../models/Services");


const seedDatabase = async () => {
  try {
    // Ensure tables exist
    await sequelize.sync({ force: false });
     await Role.bulkCreate(
      [
        { name: "Admin" },
        { name: "Service_provider" },
        { name: "Service_seeker" },
        {name:"Gharbeti"}
      ],
      { ignoreDuplicates: true } // prevent duplicates if run multiple times
    );

    const services = [
      { name: "Plumbing" },
      { name: "Electrical" },
      { name: "Carpentry" },
      { name: "Cleaning" },
      { name: "Painting" },
      { name: "Appliance Repair" },
      { name: "Landscaping" },
      { name: "Pest Control" },
      { name: "Moving Services" },
      { name: "Roofing" },
      { name: "सुत्केरी सेवा" }
    ];

    await Service.bulkCreate(services, { ignoreDuplicates: true });

    // Categories and subcategories data
    // const categories = [
    //   {
    //     name: "Plumber",
    //     subcategories: [
    //       { name: "Bathroom Leakage" },
    //       { name: "Tap Installation" },
    //       { name: "Pipe Fitting" },
    //     ],
    //   },
    //   {
    //     name: "Electrician",
    //     subcategories: [
    //       { name: "Wiring" },
    //       { name: "Fan Repair" },
    //       { name: "Light Installation" },
    //     ],
    //   },
    //   {
    //     name: "Carpenter",
    //     subcategories: [
    //       { name: "Furniture Repair" },
    //       { name: "Door Fitting" },
    //       { name: "Wood Polishing" },
    //     ],
    //   },
    // ];

    // Seed categories + subcategories
    // for (const category of categories) {
    //   const [designation] = await Designation.findOrCreate({
    //     where: { name: category.name },
    //   });

    //   // for (const sub of category.subcategories) {
    //   //   console.log("Seeding subcategory:", sub.name, "for designation:", designation.id);

    //   //   await SubCategory.findOrCreate({
    //   //     where: {
    //   //       name: sub.name,
    //   //       designationId: designation.id, 
    //   //     },
    //   //     defaults: {} 
    //   //   });
    //   // }
    // }

    console.log("Database seeded successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
};

seedDatabase();
