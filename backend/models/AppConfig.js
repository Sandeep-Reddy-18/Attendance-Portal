const mongoose = require('mongoose');

const configSchema = new mongoose.Schema({
    campusId: { type: String, required: true, unique: true },
    isLocked: { type: Boolean, default: false },
    message: { type: String, default: "This campus is currently unavailable. Please try again later." },
    disabledFeatures: { type: [String], default: [] }
});

module.exports = mongoose.model('AppConfig', configSchema);