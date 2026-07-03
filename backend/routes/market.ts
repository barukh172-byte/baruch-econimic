import express from 'express';
import YahooFinance from 'yahoo-finance2';
import NodeCache from 'node-cache';
import axios from 'axios';

const router = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;

interface MarketTicker {
  id: string;
  name: string;
  symbol: string;
  finnubSymbol?: string;
  price?: string;
  changePercent?: string;
  isUp?: boolean;
}

const TICKERS: MarketTicker[] = [
  { id: 'SPY', name: 'S&P 500', symbol: 'SPY' },
  { id: 'QQQ', name: 'Nasdaq 100', symbol: 'QQQ' },
  { id: 'DIA', name: 'Dow Jones', symbol: 'DIA' },
  { id: 'IWM', name: 'Russell 2000', symbol: 'IWM' },
  { id: 'MAGS', name: 'Magnificent 7', symbol: 'MAGS' },
  { id: 'BTC-USD', name: 'Bitcoin', symbol: 'BTC-USD', finnubSymbol: 'BINANCE:BTCUSDT' },
  { id: 'ETH-USD', name: 'Ethereum', symbol: 'ETH-USD', finnubSymbol: 'BINANCE:ETHUSDT' },
];

/**
 * Resilient ticker fetcher combining Finnub (Primary) and Yahoo (Fallback).
 * Finnub is professional and works flawlessly on Railway servers.
 */
async function fetchTickerData(ticker: MarketTicker): Promise<MarketTicker> {
  // 1. Primary Attempt: Finnub API
  if (FINNHUB_API_KEY) {
    try {
      const symbol = ticker.finnubSymbol || ticker.symbol;
      const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`;
      const response = await axios.get(url, { timeout: 5000 });
      
      const data = response.data;
      if (data && data.c !== 0) { // Finnub returns c=0 for invalid or limited symbols
        const price = data.c;
        const changePercent = data.dp || 0;
        
        return {
          ...ticker,
          price: price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
          changePercent: `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`,
          isUp: changePercent >= 0,
        };
      }
    } catch (err: any) {
      console.warn(`[BACK] Finnub fetch failed for ${ticker.symbol}: ${err.message}`);
    }
  }

  // 2. Secondary Attempt: Standard Yahoo Library (yf.quote)
  try {
    const q = await yf.quote(ticker.symbol);
    const price = q.regularMarketPrice ?? 0;
    const changePercent = q.regularMarketChangePercent ?? 0;

    return {
      ...ticker,
      price: price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      changePercent: `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`,
      isUp: changePercent >= 0,
    };
  } catch (err: any) {
    console.warn(`[BACK] Yahoo primary fetch failed for ${ticker.symbol}: ${err.message}`);
    
    // 3. Last Resort: Direct Axios call to Yahoo Chart API
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker.symbol}?interval=1d&range=1d`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'Accept': 'application/json'
        },
        timeout: 5000
      });

      const meta = response.data.chart?.result?.[0]?.meta;
      if (meta) {
        const price = meta.regularMarketPrice;
        const prevClose = meta.previousClose || price;
        const changePercent = ((price - prevClose) / prevClose) * 100;

        return {
          ...ticker,
          price: price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
          changePercent: `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`,
          isUp: changePercent >= 0,
        };
      }
    } catch (fallbackErr: any) {
      console.error(`[BACK] All fetch methods failed for ${ticker.symbol}: ${fallbackErr.message}`);
    }
  }

  return { ...ticker, price: '---', changePercent: '0%', isUp: true };
}

router.get('/indices', async (req, res) => {
  const cachedData = cache.get<MarketTicker[]>('market_indices');
  
  try {
    const results = await Promise.all(TICKERS.map(fetchTickerData));
    cache.set('market_indices', results);
    res.json({ data: results });
  } catch (error: any) {
    if (cachedData) return res.json({ data: cachedData });
    res.status(500).json({ error: 'Failed to fetch market data' });
  }
});

export default router;
