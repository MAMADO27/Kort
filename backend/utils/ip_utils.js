const ipaddr = require('ipaddr.js');

const BLOCKED_IPS = new Set([
    "private","loopback","linkLocal","uniqueLocal","unspecified","reserved",
])

function isPrivateOrReservedIP(ip) {
    try{
        if(!ipaddr.isValid(ip)){
            return false;
        }
        let address =ipaddr.parse(ip);
        if(address.kind()==="ipv6"&&address.isIPv4MappedAddress()){
            address=address.toIPv4Address();
        }
        return BLOCKED_IPS.has(address.range());
    }catch{
        return true;
    }
}

module.exports = {isPrivateOrReservedIP};