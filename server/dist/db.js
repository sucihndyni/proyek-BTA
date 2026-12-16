import { Pool } from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({
    path: fileURLToPath(new URL('../.env', import.meta.url)),
});
const connectionString = process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/belalang_tennis_academy';
export const pool = new Pool({
    connectionString,
    options: '-c search_path=public',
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
