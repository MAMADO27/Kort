const { db } = require('../config/data_base');

exports.createUser = async({name,email,passwordHash})=>{
    return db.user.create({
        data:{name,email,passwordHash},
        select:{id: true, name: true, email: true, createdAt: true}
    })
};

exports.findById=async(id)=>db.user.findUnique({where:{id}});

exports.findByEmail = async (email)=>db.user.findUnique({where:{email}});
