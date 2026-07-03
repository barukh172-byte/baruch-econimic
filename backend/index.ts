import dotenv from 'dotenv';
dotenv.config(); // Must be FIRST before any other imports that use env vars

import express from 'express';
import cors from 'cors';
import path from 'path';
import rateLimit from 'express-rate-limit';


const app = express();
app.set('trust proxy', 1); // Required for express-rate-limit behind Railway's proxy
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Global Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per `window`
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Serve static React files
app.use(express.static(path.join(__dirname, 'public')));

// Route imports
import newsRouter from './routes/news';
import summaryRouter from './routes/summary';
import podcastRouter from './routes/podcast';
import marketRouter from './routes/market';

app.use('/api/news', newsRouter);
app.use('/api/summary', summaryRouter);
app.use('/api/podcast', podcastRouter);
app.use('/api/market', marketRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', service: 'FinPulse Israel API TS' });
});

// The "catchall" handler: Express 5 compatible wildcard
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
