const AppConfig = require('../models/AppConfig');
const Telemetry = require('../models/Telemetry');
const AuditLog = require('../models/AuditLog');

// stats for a specific timeframe
const getStatsForRange = async (query = {}) => {
    const totalRequests = await Telemetry.countDocuments(query);
    const uniqueUsers = (await Telemetry.distinct('rollNumber', query)).length;
    const avgLatencyObj = await Telemetry.aggregate([
        { $match: query },
        { $group: { _id: null, avg: { $avg: "$latencyMs" } } }
    ]);
    const avgLatency = avgLatencyObj.length > 0 ? Math.round(avgLatencyObj[0].avg) : 0;
    
    return { totalRequests, uniqueUsers, avgLatency };
};

exports.getDashboardData = async (req, res) => {
    try {
        const configs = await AppConfig.find();
        
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfYesterday = new Date(startOfToday);
        startOfYesterday.setDate(startOfYesterday.getDate() - 1);

        const allTime = await getStatsForRange();
        const today = await getStatsForRange({ timestamp: { $gte: startOfToday } });
        const yesterday = await getStatsForRange({ timestamp: { $gte: startOfYesterday, $lt: startOfToday } });
        
        const recentLogs = await Telemetry.find().sort({ timestamp: -1 }).limit(50);

        const campusStatsObj = await Telemetry.aggregate([
            { $group: { _id: "$campus", count: { $sum: 1 }, avgLatency: { $avg: "$latencyMs" } } }
        ]);
        
        const chartData = campusStatsObj.map(stat => ({
            name: stat._id,
            requests: stat.count,
            latency: Math.round(stat.avgLatency)
        }));

        res.json({ 
            configs, 
            stats: { allTime, today, yesterday }, 
            recentLogs, 
            chartData 
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// Campus Lock Function
exports.toggleCampusLock = async (req, res) => {
    console.log("[ADMIN DEBUG] Request Body Received:", req.body);
    try {
        const { campus, isLocked } = req.body;
        console.log("[ADMIN DEBUG] Extracted:", { campus, isLocked });
        
        if (!campus) {
            return res.status(400).json({ error: "Campus name is required." });
        }

        const updatedConfig = await AppConfig.findOneAndUpdate(
            { campusId: campus }, 
            { isLocked: !isLocked },
            { new: true, upsert: true }
        );

        await AuditLog.create({
            adminId: req.admin?.id || 'SYSTEM',
            action: !isLocked ? 'LOCK_CAMPUS' : 'UNLOCK_CAMPUS',
            target: campus,
            status: 'SUCCESS'
        });

        res.json(updatedConfig);
    } catch (err) { 
        console.error("[ADMIN DEBUG] Toggle Error:", err);
        res.status(500).json({ error: err.message }); 
    }
};

exports.getTelemetry = async (req, res) => {
    try {
        const { page = 1, limit = 50, campus, status, timeframe, startDate, endDate, search } = req.query;
        let query = {};

        if (campus && campus !== 'ALL') query.campus = campus;
        if (status && status !== 'ALL') query.status = status === 'SUCCESS' ? 200 : { $ne: 200 };
        if (search) query.rollNumber = new RegExp(search, 'i');

        if (startDate && endDate) {
            query.timestamp = {
                $gte: new Date(startDate),
                $lte: new Date(endDate + 'T23:59:59.999Z') 
            };
        } else if (timeframe && timeframe !== 'ALL') {
            const now = new Date();
            if (timeframe === '1H') query.timestamp = { $gte: new Date(now.getTime() - 60 * 60 * 1000) };
            if (timeframe === '24H') query.timestamp = { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
            if (timeframe === '7D') query.timestamp = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const logs = await Telemetry.find(query)
            .sort({ timestamp: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const totalMatching = await Telemetry.countDocuments(query);
        
        const avgLatencyObj = await Telemetry.aggregate([
            { $match: query },
            { $group: { _id: null, avg: { $avg: "$latencyMs" } } }
        ]);
        const avgLatency = avgLatencyObj.length > 0 ? Math.round(avgLatencyObj[0].avg) : 0;

        res.json({
            logs,
            aggregates: {
                totalMatching,
                avgLatency,
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalMatching / parseInt(limit))
            }
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// Audit Logs Function
exports.getAuditLogs = async (req, res) => {
    try {
        const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(100);
        res.json(logs);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
};