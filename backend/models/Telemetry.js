const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
    rollNumber: { type: String, required: true, index: true }, 
    campus: { type: String, required: true, index: true },
    endpoint: { type: String, required: true }, 
    featureAccessed: { type: String, default: 'auth' },
    latencyMs: { type: Number, required: true }, 
    statusCode: { type: Number, required: true, index: true }, 
    errorDetails: { type: String, default: null },
    timestamp: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model('Telemetry', telemetrySchema);