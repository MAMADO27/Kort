const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const backend = path.join(__dirname, '..', 'backend');
const target = path.join(backend, '.env');
const example = path.join(backend, '.env.example');

if (fs.existsSync(target)) {
  console.log('backend/.env already exists, leaving it alone');
  process.exit(0);
}

const secret = () => crypto.randomBytes(32).toString('hex');
let text = fs.readFileSync(example, 'utf8');
const set = (key, value) => {
  text = text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`);
};

set('JWT_SECRET', secret());
set('API_KEY_PEPPER', secret());

fs.writeFileSync(target, text);
console.log('Created backend/.env with fresh secrets');