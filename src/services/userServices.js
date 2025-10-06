
const Gharbeti = require("../models/Gharbeti");
const Role = require("../models/Role");
const ServiceProvider = require("../models/ServiceProvider");
const User = require("../models/User");

const bcrypt = require("bcrypt");

const getUserById = async(id)=>{
    console.log("Fetching user by ID:", id);
    const user = await User.findOne({
        where: { id },
        attributes:{exclude:["password"]}
    });
    console.log("User found by ID:", user);
    return user;
}

const getUserByEmail = async(email)=>{
    const user = await User.findOne({where:{email}});
    console.log("User found by email:", user);
    return user;
}

const createUser = async(userData)=>{

    if(!userData.username){
        userData.username = userData.email.split("@")[0] + Math.floor(Math.random()*1000);
    }
    const user = await User.create(userData);
    return user;
}

const updateUser = async(id, userData)=>{
    const user = await User.findByPk(id);
    if(!user) throw new Error("User not found");
    await user.update(userData);
    return user;
}

const updateUserPassword = async (id, hashedPassword) => {
  const user = await User.findByPk(id);
  if (!user) throw new Error("User not found");

  // Update only the password field
  await user.update({ password: hashedPassword });

  return user;
};



const deleteUser = async(id)=>{
    const user = await User.findByPk(id);
    if(!user) throw new Error("User not found");
    await user.destroy();
    return true;
}

const restoreUser = async(id)=>{
    const user = await User.findByPk(id,{paranoid:false});
    if(!user) throw new Error("User not found");
    await user.restore();
    return user;
}

const getAllUsers = async()=>{
    const users = await User.findAll({
        attributes:{exclude:["password"]}
    });
    return users;
}


const getUsersByRole = async(roleName)=>{
    const users = await User.findAll({
        include:[{
            model:Role,
            where:{name:roleName}
        }],
        attributes:{exclude:["password"]}
    });
    return users;
}

const assignRoleToUser = async(userId, roleName)=>{
    const user = await User.findByPk(userId);
    if(!user) throw new Error("User not found");
    let role = await Role.findOne({where:{name:roleName}});
    if(!role) throw new Error("Role not found");
    await user.addRole(role);
    return true;
}

const removeRoleFromUser = async(userId, roleName)=>{
    const user = await User.findByPk(userId);
    if(!user) throw new Error("User not found");
    let role = await Role.findOne({where:{name:roleName}});
    if(!role) throw new Error("Role not found");
    await user.removeRole(role);
    return true;
}


const blockUser = async(id)=>{
    const user = await User.findByPk(id);
    if(!user) throw new Error("User not found");
    user.is_active = false;
    await user.save();
    return user;
}

const unblockUser = async(id)=>{
    const user = await User.findByPk(id);
    if(!user) throw new Error("User not found");
    user.is_active = true;
    await user.save();
    return user;
}

const comparePassword = async (inputPassword, hashedPassword) => {
    
    return await bcrypt.compare(inputPassword, hashedPassword);
}


const getUserRole = async (user) => {
    const roles = await user.getRoles();
    console.log("User roles in getUserRole:", roles.map(r => r.name));
    
    
    return roles;
}

const checkGetUserRole = async(user)=>{
    try{
        const roles = await user.getRoles();
        return roles.map(r=>r.name);

    }
    catch(err){

    }
}

const getServiceProviderFromUserId = async(userId)=>{
    const serviceProvider = await ServiceProvider.findOne({where:{userId}});
    if(!serviceProvider) throw new Error("Service Provider not found for this user. Please register as Service Provider.");
    return serviceProvider;
}

const getGharbetiFromUserId = async(userId)=>{
    const gharbeti = await Gharbeti.findOne({where:{userId}});
    if(!gharbeti) throw new Error("Gharbeti not found for this user. Please register as Gharbeti.");
    return gharbeti;
}


const checkServiceProviderFromUserId = async(userId)=>{
    const serviceProvider = await ServiceProvider.findOne({where:{userId}});
    return serviceProvider ? serviceProvider : null;
}


module.exports = {
    getUserById,
    getUserByEmail,
    createUser,
    updateUser,
    deleteUser,
    restoreUser,
    getAllUsers,
    getUsersByRole,
    assignRoleToUser,
    removeRoleFromUser,
    blockUser,
    unblockUser,
    comparePassword,
    getUserRole,
    checkGetUserRole,
    getServiceProviderFromUserId,
    getGharbetiFromUserId,
    checkServiceProviderFromUserId,
    updateUserPassword

}