// bookingapp_server/server.js
import 'dotenv/config';
import express from 'express';
import pool from './db/pool.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'bookingapp_server', timestamp: new Date().toISOString() });
});

app.get('/api/db/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as now, version();');
    res.json({ ok: true, now: result.rows[0].now, version: result.rows[0].version });
  } catch (err) {
    console.error('DB ERROR:', err);
    res.status(500).json({ ok: false, error: 'DB connection failed' });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const { user_id, title, start_time, end_time } = req.body || {};
    if (!user_id || !title || !start_time || !end_time) {
      return res.status(400).json({ error: 'user_id, title, start_time, end_time sono obbligatori' });
    }
    const q = `
      INSERT INTO appointments (user_id, title, start_time, end_time)
      VALUES ($1, $2, $3, $4)
      RETURNING id, user_id, title, start_time, end_time, created_at
    `;
    const { rows } = await pool.query(q, [user_id, title, start_time, end_time]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('CREATE APPOINTMENT ERROR:', err);
    res.status(500).json({ error: 'creation failed' });
  }
});

// Lista appuntamenti (filtri opzionali: user_id, from, to)
app.get('/api/appointments', async (req, res) => {
  try {
    const { user_id, from, to } = req.query;
    const cond = [];
    const params = [];
    let i = 1;

    if (user_id) { cond.push(`user_id = $${i++}`); params.push(user_id); }
    if (from)    { cond.push(`start_time >= $${i++}`); params.push(from); }
    if (to)      { cond.push(`start_time <  $${i++}`); params.push(to); }

    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const q = `
      SELECT id, user_id, title, start_time, end_time, created_at
      FROM appointments
      ${where}
      ORDER BY start_time ASC
      LIMIT 200
    `;
    const { rows } = await pool.query(q, params);
    res.json(rows);
  } catch (err) {
    console.error('LIST APPOINTMENTS ERROR:', err);
    res.status(500).json({ error: 'query failed' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { email, name } = req.body || {};
    if (!email || !name) return res.status(400).json({ error: 'email e name sono obbligatori' });

    const q = `
      INSERT INTO users (email, name)
      VALUES ($1, $2)
      RETURNING id, email, name, created_at
    `;
    const { rows } = await pool.query(q, [email, name]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = unique_violation (email già usata)
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email già registrata' });
    }
    console.error('CREATE USER ERROR:', err);
    return res.status(500).json({ error: 'insert failed' });
  }
});

// LISTA UTENTI
app.get('/api/users', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, name, created_at FROM users ORDER BY created_at DESC;'
    );
    res.json(rows);
  } catch (err) {
    console.error('LIST USERS ERROR:', err);
    res.status(500).json({ error: 'query failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
