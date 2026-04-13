// engine/scanner.js

const { logPattern } = require('../utils/csvLogger');
const logger = require('../utils/logger');

// Store latest prices from each venue
const priceCache = {};

async function scanner(priceData, arbEvents) {

    const { price, venue, venueFee, token } = priceData;

    if (price == null || Number.isNaN(price)) {
        console.log(`[SCAN] ${venue} returned invalid price; waiting for valid data.`);
        return;
    }

    priceCache[venue] = {
        price,
        fee: Number(venueFee) || 0,
        timestamp: Date.now()
    };

    const validVenues = Object.entries(priceCache)
        .filter(([, data]) => data.price != null && !Number.isNaN(data.price))
        .map(([name, data]) => ({ venue: name, ...data }));

    if (validVenues.length < 2) {
        console.log(`[SCAN] Waiting for at least two valid venue prices...`);
        return;
    }

    // Find the cheapest and most expensive venue prices
    const sorted = validVenues.slice().sort((a, b) => a.price - b.price);
    const buy = sorted[0];
    const sell = sorted[sorted.length - 1];

    const tradeSizeSOL = 10;
    const gapPercent = ((sell.price - buy.price) / buy.price) * 100;
    const tradingFeeCost = tradeSizeSOL * ((buy.price * buy.fee) + (sell.price * sell.fee));
    const jitoTip = 0.001;
    const grossProfit = (sell.price - buy.price) * tradeSizeSOL;
    const netProfit = grossProfit - tradingFeeCost - jitoTip;

    console.log(`[SCAN] ${buy.venue}: ${buy.price.toFixed(6)} | ${sell.venue}: ${sell.price.toFixed(6)} | gap ${gapPercent.toFixed(4)}%`);
    console.log(`[PROFIT] Gross: ${grossProfit.toFixed(6)} | Fees: ${tradingFeeCost.toFixed(6)} | Net: ${netProfit.toFixed(6)}`);

    logPattern({
        token: token,
        price: buy.price,
        venue: `${buy.venue}->${sell.venue}`,
        gapPercent: gapPercent,
        netProfit: netProfit,
        isActionable: netProfit > 0.05
    });

    if (netProfit > 0.05) {
        arbEvents.emit('opportunity_found', {
            profit: netProfit.toFixed(6),
            currency: "SOL",
            buyAt: buy.venue,
            sellAt: sell.venue
        });
    }
}

module.exports = { scanner };