import Parser from 'rss-parser';
import { log, ServiceName } from '../utils/logger';
import YahooFinance from 'yahoo-finance2';
import { getNewsTags, tagNewsItem } from '../utils/tagger';
import crypto from 'crypto';


const parser = new Parser();
const yf = new (YahooFinance as any)();

// Categorized ticker batches for the terminal experience
const BATCHES = {
  Markets: ['^GSPC', '^IXIC', '^DJI', '^RUT', '^VIX'],
  Sectors: ['XLF', 'XLK', 'XLE', 'XLV', 'XLI', 'XLY', 'XLP', 'XLB', 'XLU', 'XLRE', 'XLC'],
  Stocks: [
    'AAPL', 'MSFT', 'AMZN', 'NVDA', 'GOOGL', 'META', 'TSLA', 'BRK-B', 'LLY', 'V',
    'MA', 'AVGO', 'HD', 'JPM', 'PG', 'UNH', 'COST', 'JNJ', 'ORCL', 'ADBE',
    'CRM', 'AMD', 'NFLX', 'WMT', 'XOM', 'BAC'
  ],
  Crypto: ['BTC-USD', 'ETH-USD', 'SOL-USD', 'DOGE-USD']
};

export async function scrapeYahooFinance(): Promise<any[]> {
  try {
    const rssResults: any[] = [];
    const libResults: any[] = [];

    log(ServiceName.RETRIEVER, 'YAHOO', 'Starting Hybrid Yahoo Finance scraping (RSS + Library)...');

    // 1. Parallel RSS Feeds
    const categoryEntries = Object.entries(BATCHES);
    const rssPromises = categoryEntries.map(([category, tickers]) => {
      const url = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${tickers.join(',')}&region=US&lang=en-US`;
      return parser.parseURL(url).then(feed => ({ category, items: feed.items }));
    });

    // 2. Parallel Library Searches (Top 15 Most Active Tickers)
    const hotTickers = [...BATCHES.Markets, ...BATCHES.Stocks.slice(0, 10)];
    const libPromises = hotTickers.map(ticker =>
      yf.search(ticker).catch(() => ({ news: [] }))
    );

    const [resolvedCategories, resolvedLib] = await Promise.all([
      Promise.all(rssPromises),
      Promise.all(libPromises)
    ]);

    // Process RSS Items
    resolvedCategories.forEach(({ category, items }) => {
      items.forEach((item, index) => {
        const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
        const iso = pubDate.toISOString();

         const linkHash = crypto.createHash('md5').update(item.link || '').digest('hex');
         rssResults.push({
           id: `yahoo-rss-${category.toLowerCase()}-${linkHash}`,
           title: item.title,
           link: item.link,
           source: 'Yahoo Finance',
           category: category,
           tags: getNewsTags(item.title || ''),
           isoDate: iso,
           timestamp: formatTimestamp(pubDate)
         });
      });
    });

    // Process Library Items
    resolvedLib.forEach((res: any) => {
      if (res && res.news) {
        res.news.forEach((n: any, index: number) => {
          const pubDate = n.providerPublishTime ? new Date(n.providerPublishTime) : new Date();
           const linkHash = crypto.createHash('md5').update(n.link || '').digest('hex');
            libResults.push({
              id: `yahoo-lib-${linkHash}`,
              title: n.title,
              link: n.link,
              source: n.publisher || 'Yahoo Finance',
              category: tagNewsItem(n.title || ''),
             tags: getNewsTags(n.title || ''),
             isoDate: pubDate.toISOString(),
             timestamp: formatTimestamp(pubDate)
           });
        });
      }
    });

    // 3. Combine and Deduplicate by Title (normalized)
    const combined = [...rssResults, ...libResults];
    const uniqueMap = new Map();
    combined.forEach(item => {
      // Normalize title for deduplication
      const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
      if (!uniqueMap.has(normTitle)) {
        uniqueMap.set(normTitle, item);
      }
    });

    const finalResults = Array.from(uniqueMap.values());
    log(ServiceName.RETRIEVER, 'YAHOO', `Hybrid fetch complete. RSS: ${rssResults.length}, Lib: ${libResults.length}, Unique: ${finalResults.length}`);

    return finalResults;
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'YAHOO_ERROR', `Error in Hybrid Yahoo Finance scraping: ${error.message}`);
    return [];
  }
}

function formatTimestamp(date: Date): string {
  if (isNaN(date.getTime())) return 'Just now';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} ${hours}:${minutes}`;
}
