import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import NodeCache from 'node-cache';
import { scrapeYahooFinance } from './scraper/yahooFinance';
import { scrapeCNBC } from './scraper/cnbc';
import { scrapeMarketWatch } from './scraper/marketwatch';
import { scrapeFinnhub } from './scraper/finnhub';
import { scrapeTickerNews } from './scraper/tickerSearch';
import { tagNewsItem } from './utils/tagger';
import { log, ServiceName } from './utils/logger';

dotenv.config();

const app = express();
const port = process.env.RETRIEVER_PORT || 8081;
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes cache

app.use(cors());
app.use(express.json());

// Background Poller Configuration
const POLLING_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Global Archive State (In-Memory)
let newsHistory: any[] = [];
const MAX_HISTORY = 1000;

async function pollNews() {
  const startTime = Date.now();
  try {
    log(ServiceName.RETRIEVER, 'POLLER', '--- Scheduled News Poll Started ---');
    
    log(ServiceName.RETRIEVER, 'POLLER', 'Fetching from all sources in parallel...');
    const [yahooNews, cnbcNews, mwNews, fhNews] = await Promise.all([
      scrapeYahooFinance(),
      scrapeCNBC(),
      scrapeMarketWatch(),
      scrapeFinnhub()
    ]);
    
    log(ServiceName.RETRIEVER, 'POLLER', `Raw counts: Yahoo(${yahooNews.length}), CNBC(${cnbcNews.length}), MW(${mwNews.length}), Finnhub(${fhNews.length})`);
    
    const incomingNews = [...yahooNews, ...cnbcNews, ...mwNews, ...fhNews];
    log(ServiceName.RETRIEVER, 'POLLER', `Total raw items collected: ${incomingNews.length}`);

    // 1. Deduplicate incoming items among themselves
    const uniqueIncomingMap = new Map();
    incomingNews.forEach(item => {
      if (!uniqueIncomingMap.has(item.link)) {
        uniqueIncomingMap.set(item.link, item);
      }
    });
    const uniqueIncoming = Array.from(uniqueIncomingMap.values());

    // 2. Identify strictly NEW items (not already in history)
    const existingLinks = new Set(newsHistory.map(item => item.link));
    const strictlyNewItems = uniqueIncoming.filter(item => !existingLinks.has(item.link));

    // 3. Tag and Prepend new items to history
    let taggedCount = 0;
    strictlyNewItems.forEach(item => {
      const oldCat = item.category;
      item.category = tagNewsItem(item.title, item.category);
      if (oldCat !== item.category) taggedCount++;
    });

    if (strictlyNewItems.length > 0) {
      newsHistory = [...strictlyNewItems, ...newsHistory];
      
    // 5. SORT by isoDate DESC
    newsHistory.sort((a: any, b: any) => {
      return new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime();
    });

    // --- ARCHIVE DIAGNOSTICS ---
    const dayStats: Record<string, number> = {};
    const catStats: Record<string, number> = {};
    const srcStats: Record<string, number> = {};
    
    newsHistory.forEach(item => {
      const dateKey = new Date(item.isoDate).toLocaleDateString('en-GB'); // DD/MM/YYYY
      dayStats[dateKey] = (dayStats[dateKey] || 0) + 1;
      
      const catKey = item.category || 'Uncategorized';
      catStats[catKey] = (catStats[catKey] || 0) + 1;

      const srcKey = item.source || 'Unknown';
      srcStats[srcKey] = (srcStats[srcKey] || 0) + 1;
    });
    
    log(ServiceName.RETRIEVER, 'ARCHIVE_STATS', `Days: ${JSON.stringify(dayStats)}`);
    log(ServiceName.RETRIEVER, 'ARCHIVE_STATS', `Categories: ${JSON.stringify(catStats)}`);
    log(ServiceName.RETRIEVER, 'ARCHIVE_STATS', `Sources: ${JSON.stringify(srcStats)}`);
    // ---------------------------

    log(ServiceName.RETRIEVER, 'POLLER', `Added ${strictlyNewItems.length} new items. Archive re-sorted chronologically.`);
    } else {
      log(ServiceName.RETRIEVER, 'POLLER', 'No new items discovered in this poll.');
    }

    // 4. Enforce Hard Cap (Truncate oldest items)
    if (newsHistory.length > MAX_HISTORY) {
      newsHistory = newsHistory.slice(0, MAX_HISTORY);
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log(ServiceName.RETRIEVER, 'POLLER', `Tagger processed ${taggedCount} items in this batch.`);
    
    // Keep 'latest_news' cache for dashboard immediate view (optional but good for backwards compatibility)
    cache.set('latest_news', newsHistory.slice(0, 50));
    
    log(ServiceName.RETRIEVER, 'POLLER', `--- Poll Finished in ${duration}s. Total History: ${newsHistory.length} ---`);
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'ERROR', `Poll CRITICAL FAILURE after ${((Date.now() - startTime) / 1000).toFixed(2)}s: ${error.message}`);
  }
}

// API Routes
app.get('/api/news', (req, res) => {
  const offset = parseInt(req.query.offset as string) || 0;
  const limit = parseInt(req.query.limit as string) || 20;
  
  log(ServiceName.RETRIEVER, 'API', `GET /api/news - Offset: ${offset}, Limit: ${limit} from ${req.ip}`);
  
  const slice = newsHistory.slice(offset, offset + limit);
  const hasMore = offset + limit < newsHistory.length;

  res.json({ 
    success: true, 
    data: slice, 
    hasMore,
    totalAvailable: newsHistory.length 
  });
});

app.get('/api/news/ticker/:symbol', async (req, res) => {
  const { symbol } = req.params;
  const offset = parseInt(req.query.offset as string) || 0;
  const limit = parseInt(req.query.limit as string) || 20;

  log(ServiceName.RETRIEVER, 'API', `GET /api/news/ticker/${symbol} - Deep Search requested (offset: ${offset}, limit: ${limit})`);
  try {
    const tickerNews = await scrapeTickerNews(symbol);
    
    // Paginate the array
    const slice = tickerNews.slice(offset, offset + limit);
    const hasMore = offset + limit < tickerNews.length;

    log(ServiceName.RETRIEVER, 'API', `GET /api/news/ticker/${symbol} - Search complete. Slice length: ${slice.length}, Total: ${tickerNews.length}. HasMore: ${hasMore}`);
    res.json({ success: true, data: slice, hasMore, totalAvailable: tickerNews.length });
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'ERROR', `API Ticker fetch failed for ${symbol}: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Retriever' });
});

// Initialization
app.listen(port, () => {
  log(ServiceName.RETRIEVER, 'STARTUP', `Retriever service listening on port ${port}`);
  
  // Initial poll
  pollNews();
  
  // Schedule subsequent polls
  setInterval(pollNews, POLLING_INTERVAL);
});
