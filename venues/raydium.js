// venues/raydium.js
const { PublicKey } = require('@solana/web3.js');
const tokens = require('../tokens/tokens');

module.exports = {
    name: "Raydium",
    fee: 0.0025,
    priority: "high",
    description: "Raydium AMM V4 liquidity pool",
    pool: tokens.WIF_POOL,

    async fetchPrice(connection) {
        try {
            const poolKey = new PublicKey(this.pool);
            const accountInfo = await connection.getAccountInfo(poolKey);

            if (!accountInfo || !accountInfo.data) {
                console.error('[RAYDIUM] No account data');
                return null;
            }

            const data = accountInfo.data;

            // Raydium AMM layout vault addresses
            const baseVault = new PublicKey(data.slice(336, 368));
            const quoteVault = new PublicKey(data.slice(368, 400));

            // Fetch vault balances
            const baseBalance = await connection.getTokenAccountBalance(baseVault);
            const quoteBalance = await connection.getTokenAccountBalance(quoteVault);

            const baseAmount = baseBalance.value.uiAmount;
            const quoteAmount = quoteBalance.value.uiAmount;

            if (!baseAmount || !quoteAmount) return null;

            // WIF/SOL price
            const price = quoteAmount / baseAmount;

            return price;

        } catch (err) {
            console.error(`[RAYDIUM_ERROR] ${err.message}`);
            return null;
        }
    }
};