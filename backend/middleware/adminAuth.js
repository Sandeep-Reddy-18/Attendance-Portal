const adminAuth = (req, res, next) => {
    const key = req.headers['x-admin-key'];
    if (!key || key !== process.env.ADMIN_PASSPHRASE) {
        return res.status(403).json({ error: "Access Denied: Invalid Admin Key" });
    }
    next();
};

module.exports = adminAuth;