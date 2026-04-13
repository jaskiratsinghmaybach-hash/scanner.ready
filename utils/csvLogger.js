const fs = require('fs');
const path = require('path');

// We use path.resolve to make sure we are definitely in the right spot
const logsDir = path.join(__dirname, '../logs');
const csvFilePath = path.join(logsDir, 'mev_patterns.csv');

// --- THE FIX: CRITICAL CHECK ---
if (!fs.existsSync(logsDir)) {
    console.log("📂 Creating missing logs directory...");
    fs.mkdirSync(logsDir, { recursive: true });
}

// Initialize with deep-analysis headers
if (!fs.existsSync(csvFilePath)) {
    const headers = 'Timestamp,Token,Price_SOL,Venue,Gap_%,Net_Profit_SOL,Is_Actionable\n';
    fs.writeFileSync(csvFilePath, headers);
    console.log("📝 Initialized new CSV pattern ledger.");
}

function logPattern(data) {
    const row = [
        new Date().toISOString(),
        data.token || 'WIF',
        (data.price || 0).toFixed(9),
        data.venue || 'Unknown',
        (data.gapPercent || 0).toFixed(4),
        (data.netProfit || 0).toFixed(6),
        data.isActionable ? 'TRUE' : 'FALSE'
    ].join(',') + '\n';

    fs.appendFile(csvFilePath, row, (err) => {
        if (err) console.error('❌ CSV Write Error:', err);
    });
}

module.exports = { logPattern };
