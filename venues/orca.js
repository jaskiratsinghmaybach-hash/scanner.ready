// venues/orca.js
const { PublicKey } = require('@solana/web3.js');
const { OrcaWhirlpoolClient, OrcaNetwork } = require('@orca-so/whirlpool-sdk');

const WIF_MINT = new PublicKey('EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm');
const SOL_MINT = new PublicKey('So11111111111111111111111111111111111111112');
const ORCA_POOL_OVERRIDE = process.env.ORCA_WIF_SOL_POOL || null;
const CANDIDATE_TICK_SPACINGS = [64, 128, 256, 512, 1024, 2048];
let knownPoolAddress = ORCA_POOL_OVERRIDE;

async function findOrcaPoolAddress(client) {
    if (knownPoolAddress) return new PublicKey(knownPoolAddress);

    for (const tickSpacing of CANDIDATE_TICK_SPACINGS) {
        try {
            const poolPda = client.pool.derivePDA(WIF_MINT, SOL_MINT, tickSpacing);
            const pool = await client.getPool(poolPda.publicKey);
            if (pool) {
                knownPoolAddress = poolPda.publicKey.toBase58();
                console.log(`[Orca] Found WIF/SOL pool ${knownPoolAddress} (tickSpacing ${tickSpacing})`);
                return poolPda.publicKey;
            }
        } catch (err) {
            // Ignore invalid PDA or missing pool results
        }
    }

    return null;
}

function normalizePoolPrice(pool) {
    if (!pool || pool.price == null) return null;
    if (typeof pool.price === 'number') return pool.price;
    if (typeof pool.price.toNumber === 'function') return pool.price.toNumber();
    return Number(pool.price);
}

module.exports = {
    name: 'Orca',
    fee: 0.003,

    async fetchPrice(connection) {
        try {
            const orcaClient = new OrcaWhirlpoolClient({
                network: OrcaNetwork.MAINNET,
                connection
            });

            if (!knownPoolAddress) {
    const discovered = await findOrcaPoolAddress(orcaClient);
    if (!discovered) {
        console.warn('[Orca] No WIF/SOL pool found for this connection.');
        return null;
    }
    knownPoolAddress = discovered.toBase58();
}

const poolAddress = new PublicKey(knownPoolAddress);

            if (!poolAddress) {
                console.warn('[Orca] No WIF/SOL pool found for this connection.');
                return null;
            }

            const pool = await orcaClient.getPool(poolAddress);
            if (!pool) {
                console.warn('[Orca] Pool account exists but returned no data.');
                return null;
            }

            const price = normalizePoolPrice(pool);
            if (price == null || Number.isNaN(price)) {
                console.warn('[Orca] Pool price is invalid.');
                return null;
            }
            

            return 1 / price;
        } catch (err) {
            console.error(`[ORCA_ERROR] ${err.message}`);
            return null;
        }
    }
};