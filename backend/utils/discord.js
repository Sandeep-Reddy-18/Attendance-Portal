const axios = require('axios');

const sendDiscordAlert = async (campus, errorMsg, rawRoll, rawPwd) => {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) return;

    try {
        await axios.post(webhookUrl, {
            embeds: [{
                title: `🚨 CRITICAL PARSER ERROR: ${campus}`,
                description: `**Error:** ${errorMsg}\n**Roll:** ${rawRoll}`,
                color: 16711680,
                timestamp: new Date().toISOString()
            }]
        });
    } catch (err) {
        console.error("[DISCORD] Failed to send alert:", err.message);
    }
};

module.exports = sendDiscordAlert;