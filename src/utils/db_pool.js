const sql = require('mssql');
const config         = require('../../db_config.json');
let db_pool;

async function getPool() {
    if (!db_pool) {
        try {
            const pool = await new sql.ConnectionPool(config).connect();
            console.log('✅ MSSQL 연결 성공');
            db_pool = pool;
        } catch (err) {
            console.error('❌ MSSQL 연결 실패', err);
            process.exit(1);
        }
    }
    return db_pool;
}

module.exports = getPool;