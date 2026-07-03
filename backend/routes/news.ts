import express from 'express';
import axios from 'axios';
import { log, ServiceName } from '../utils/logger';

const router = express.Router();
const RETRIEVER_URL = process.env.RETRIEVER_URL || 'http://localhost:8081';

// GET /api/news/ticker/:symbol - Deep Search Engine
router.get('/ticker/:symbol', async (req, res) => {
  const { symbol } = req.params;
  try {
    if (!symbol) return res.status(400).json({ success: false, error: 'Symbol is required' });

    log(ServiceName.BACKEND, 'NEWS', `Requesting deep news for ${symbol} (offset: ${req.query.offset}, limit: ${req.query.limit}) from retriever...`);
    const { data } = await axios.get(`${RETRIEVER_URL}/api/news/ticker/${symbol}`, {
      params: { offset: req.query.offset, limit: req.query.limit }
    });
    
    res.json(data);
  } catch (error: any) {
    log(ServiceName.BACKEND, 'ERROR', `Failed to fetch ticker news for ${symbol || 'unknown'}: ${error.message}`);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// GET /api/news - Global Dashboard Feed
router.get('/', async (req, res) => {
  const { offset = 0, limit = 20 } = req.query;
  try {
    log(ServiceName.BACKEND, 'NEWS', `Requesting news from retriever (offset: ${offset}, limit: ${limit})...`);
    const { data } = await axios.get(`${RETRIEVER_URL}/api/news`, {
      params: { offset, limit }
    });
    
    res.json(data);
  } catch (error: any) {
    log(ServiceName.BACKEND, 'ERROR', `Failed to fetch news: ${error.message}`);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

export default router;
