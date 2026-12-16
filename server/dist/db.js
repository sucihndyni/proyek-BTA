import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();
const connectionString = process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/belalang_tennis_academy';
export const pool = new Pool({
    connectionString,
});
export async function checkDbHealth() {
    try {
        await pool.query('SELECT 1');
        return true;
    }
    catch {
        return false;
    }
}
