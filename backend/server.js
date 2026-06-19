require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/db'); 
const guardian = require('./middleware/guardian'); 
const adminAuth = require('./middleware/adminAuth');
const adminController = require('./controllers/adminController');

const ausController = require('./controllers/ausController');
const aecController = require('./controllers/aecController'); 
const acetController = require('./controllers/acetController'); 

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

const allowedOrigins = [
    process.env.FRONTEND_URL, 
    'http://localhost:5173',
    'http://localhost:3000',
    'http://192.168.29.194:5173'
    
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.error(`[SECURITY] Blocked unauthorized CORS request from: ${origin}`);
            callback(new Error('Not allowed by CORS security policies.'));
        }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key'],
    credentials: true
}));

app.use(express.json());

// --- ADMIN ROUTES ---
app.get('/api/admin/dashboard', adminAuth, adminController.getDashboardData);
app.post('/api/admin/toggle', adminAuth, adminController.toggleCampusLock);
app.get('/api/admin/logs', adminAuth, adminController.getTelemetry);
app.get('/api/admin/audit', adminAuth, adminController.getAuditLogs);

// --- MAIN ROUTE ---
app.post('/api/verify', guardian, async (req, res) => {
    let { rollNumber, password, campus, turnstileToken } = req.body; 
    if (!rollNumber || !password || !campus) return res.status(400).json({ error: "Missing credentials or campus selection." });
    
    rollNumber = rollNumber.trim().toUpperCase();
    campus = campus.trim().toUpperCase();
    
    try {
        switch(campus) {
            case 'AUS': return await ausController.verify(rollNumber, password, turnstileToken, res);
            case 'AEC': return await aecController.verify(rollNumber, password, res);
            case 'ACET': return await acetController.verify(rollNumber, password, res);
            default: return res.status(400).json({ error: "Invalid campus selection." });
        }
    } catch (err) {
        console.error("Verification Error:", err);
        return res.status(500).json({ error: "An internal server error occurred." });
    }
});

app.listen(PORT, () => console.log(`Backend router live on PORT ${PORT}`));