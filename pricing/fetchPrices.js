// pricing/fetchPrices.js

const { Connection } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

async function fetchPrices(arbEvents) {

    try {

        const connection = new Connection(
            process.env.RPC_HTTP_URL.replace(/['"]/g, '').trim(),
            {
                wsEndpoint: process.env.RPC_WS_URL.replace(/['"]/g, '').trim(),
                commitment: 'processed'
            }
        );

        console.log("[NETWORK] Helius RPC connected");

        // Load all venue modules dynamically
        const venuesPath = path.join(__dirname, "../venues");

        const venues = fs
  .readdirSync(venuesPath)
  .filter(file => file.endsWith(".js"))
  .map(file => require(`../venues/${file}`));

        console.log(`[INFO] Loaded venues: ${venues.map(v => v.name).join(", ")}`);

        const updatePrices = async () => {

            for (const venue of venues) {

                if (!venue.fetchPrice) continue;

                try {

                    const price = await venue.fetchPrice(connection);

                    if (price == null) continue;

                    console.log(
                        `[PRICE_FEED] WIF/SOL: ${price.toFixed(6)} | ${venue.name}`
                    );

                    arbEvents.emit('price_update', {
                        token: "WIF",
                        price,
                        venue: venue.name,
                        venueFee: venue.fee,
                        timestamp: Date.now()
                    });

                } catch (err) {

                    console.error(`[${venue.name}] ${err.message}`);

                }

            }

        };

        // Poll every second
        setInterval(updatePrices, 2500);

        updatePrices();

    } catch (err) {

        console.error(`[CRITICAL] Initialization Error: ${err.message}`);
        process.exit(1);

    }

}

module.exports = { fetchPrices };