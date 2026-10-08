const dns = require('dns').promises;

async function resolveHostname(hostname){
    try{
        const result = await dns.lookup(hostname,{all:true, verbatim:true});  
        return result.map(entry => entry.address); 
    }catch{
        return [];
    }
}

module.exports = {resolveHostname};