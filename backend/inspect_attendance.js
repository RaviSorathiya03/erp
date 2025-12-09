const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:Ravi1234@localhost:5434/task-employ?sslmode=disable',
});

async function inspect() {
    try {
        const res = await pool.query(
            `SELECT date, in_time, out_time, status FROM attendance 
       WHERE employee_id = 2 AND date >= '2025-12-01' AND date <= '2025-12-31' 
       ORDER BY date`
        );
        console.table(res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

inspect();
