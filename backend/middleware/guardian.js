const AppConfig = require('../models/AppConfig');
const Telemetry = require('../models/Telemetry');

const guardian = async (req, res, next) => {
    const { campus, rollNumber } = req.body;
    
    if (campus) {
        try {
            const config = await AppConfig.findOne({ campusId: campus.toUpperCase() });
            if (config && config.isLocked) {
                console.log(`[GUARDIAN] Blocked access to ${campus} (Maintenance Mode)`);
                return res.status(403).json({ error: config.message, isLocked: true });
            }
            if (config && config.disabledFeatures.length > 0) {
                req.disabledFeatures = config.disabledFeatures;
            }
        } catch (err) {
            console.log(`[GUARDIAN] Config check failed, failing open.`);
        }
    }

    const startTime = Date.now();

    const originalSend = res.send;
    let responseBody;
    res.send = function (body) {
        responseBody = body;
        originalSend.call(this, body);
    };

    res.on('finish', async () => {
        const latency = Date.now() - startTime;
        
        if (rollNumber && campus) {
            try {
                let errorDetails = null;
                if (res.statusCode >= 400) {
                    try {
                        const parsedBody = JSON.parse(responseBody);
                        errorDetails = parsedBody.error || "Unknown Error";
                    } catch (e) {
                        errorDetails = "Non-JSON Error Response";
                    }
                }

                let feature = 'scrape';
                if (req.originalUrl.includes('admin')) feature = 'admin';

                await Telemetry.create({
                    rollNumber: rollNumber.toUpperCase(),
                    campus: campus.toUpperCase(),
                    endpoint: req.originalUrl,
                    featureAccessed: feature,
                    latencyMs: latency,
                    statusCode: res.statusCode,
                    errorDetails: errorDetails
                });
                
            } catch (err) {
                console.log(`[GUARDIAN] Telemetry log failed.`, err.message);
            }
        }
    });

    next();
};

module.exports = guardian;