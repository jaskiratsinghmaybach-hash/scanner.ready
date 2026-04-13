// index.js - The Nerve Center
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

require('dotenv').config();
const EventEmitter = require('events');
const { fetchPrices } = require('./pricing/fetchPrices');
const { scanner } = require('./engine/scanner');
const logger = require('./utils/logger');

const arbEvents = new EventEmitter();

async function main() {
    console.clear(); // Cleans the terminal for a fresh start
    console.log("--------------------------------------------------");
    console.log("🚀 INITIALIZING MEV ULTIMATE BOT | 2026 EDITION");
    console.log("--------------------------------------------------");

    // 1. Scout (Pricing Engine)
    // Listens to Mainnet and emits 'price_update'
    fetchPrices(arbEvents);

    // 2. Brain (Scanner Engine)
    // Analyzes the gap and checks for a 'Green Signal'
    arbEvents.on('price_update', (data) => {
        scanner(data, arbEvents);
    });

    // 3. Execution Listener (The Signal Receiver)
    arbEvents.on('opportunity_found', (opportunity) => {
        // FIX: We use 'opportunity.profit' to match the Scanner's key
        const profit = opportunity.profit; 
        console.log("--------------------------------------------------");
        console.log(`   \n[${new Date().toLocaleTimeString()}]`);
        console.log(`🔥 [SIGNAL] Profit Found: ${profit} SOL`);
        
        console.log("             ------------------------             ");

        // Future Step: engineGate(opportunity, arbEvents);
    });

    logger.info("✅ System Live. Monitoring Meme-Coin Liquidity...");
}

main().catch(err => {
    logger.error("❌ SYSTEM CRASH: " + err.stack);
});
