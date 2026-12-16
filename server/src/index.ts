import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { checkDbHealth } from './db.js';
import { adminRouter } from './routes/admin.js';
import { publicRouter } from './routes/public.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  const dbReady = await checkDbHealth();
  res.json({ ok: true, database: dbReady ? 'connected' : 'disconnected' });
});

app.use('/api/public', publicRouter);
app.use('/api/admin', adminRouter);

app.listen(port, () => {
  console.log(`BTA API server listening on http://localhost:${port}`);
});
