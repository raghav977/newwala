const User = require("../models/User");

const checkEmailExists = async(email)=>{
    const user = await User.findOne({where:{email}});
    return user ? true : false;
}

const fieldsValidation = (...fields)=>{
    console.log("fieldsValidation called with fields:", fields);
    for(const field of fields){
        console.log("Validating field:", field);
        console.log("true? ",field.trim() !== "");
        if(!field || field.trim() === ""){
            return false;
        }
    }
    return true;
}

const checkValueInModel = async(Model, field, value)=>{
    const record = await Model.findOne({where:{[field]:value}});
    return record ? record : false;
}

const getValueInModel = async(Model, field, value)=>{
    const record = await Model.findOne({where:{[field]:value}});
    return record ? record : null;
}
module.exports = {
    checkEmailExists,
    fieldsValidation,
    checkValueInModel,
    getValueInModel
}