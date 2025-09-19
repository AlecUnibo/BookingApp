// bookingapp_server/db/pool.js
import { Pool } from 'pg';

const cfg = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
};

// Guardie: evitiamo password undefined/non-string
for (const [k, v] of Object.entries(cfg)) {
  if (v === undefined || v === null || (k === 'password' && typeof v !== 'string')) {
    throw new Error(`DB config error: invalid ${k}. Check your .env.`);
  }
}

const pool = new Pool(cfg);
export default pool;
