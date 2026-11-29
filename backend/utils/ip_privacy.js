const net = require('net');

const expandIpv6 = (ip) => {
    const [head, tail = ''] = ip.split('::');
    const first = head ? head.split(':') : [];
    const last = tail ? tail.split(':') : [];
    if (!ip.includes('::')) return first;
    return [...first, ...Array(8 - first.length - last.length).fill('0'), ...last];
};

// IPv4: zero the last number. IPv6: keep the first 48 bits. Anything else: null.
const anonymizeIp = (ip) => {
    if (typeof ip !== 'string') return null;
    const clean = ip.replace(/^::ffff:/i, ''); // an IPv4 address written inside IPv6
    if (net.isIPv4(clean)) return clean.replace(/\.\d+$/, '.0');
    if (net.isIPv6(clean)) return `${expandIpv6(clean).slice(0, 3).join(':')}::`;
    return null;
};

module.exports = { anonymizeIp };