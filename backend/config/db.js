const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        if (process.env.NODE_ENV === 'development') {
                console.log(`[DATABASE] MongoDB Connected: ${conn.connection.host}`);
        }
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.error(`[DATABASE] Error: ${error.message}`);
        }
    }
};

module.exports = connectDB;