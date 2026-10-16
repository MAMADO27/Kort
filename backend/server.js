require('dotenv/config');
const app = require('./app');
const {connectDb}=require ('./config/data_base');
const { connectRedis } = require('./config/redis_client');

const PORT = process.env.PORT || 3000;
const start = async () => {
    await connectDb();
    await connectRedis();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

start().catch((err)=>{
    console.error(err);
    process.exit(1);
});