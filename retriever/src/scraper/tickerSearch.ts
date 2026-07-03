import Parser from 'rss-parser';
import { log, ServiceName } from '../utils/logger';
import YahooFinance from 'yahoo-finance2';
import { getNewsTags, tagNewsItem } from '../utils/tagger';
import { scrapeFinnhubTicker } from './finnhub';
import crypto from 'crypto';

const parser = new Parser();
const yf = new (YahooFinance as any)();

// Memory Cache for Ticker Search Results to avoid slow pagination requests
const SEARCH_CACHE = new Map<string, { data: any[], timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function scrapeTickerNews(symbol: string): Promise<any[]> {
  const query = symbol.trim();
  const tickerSymbol = query.toUpperCase();
  log(ServiceName.RETRIEVER, 'TICKER_SCRAPE', `Starting Hybrid Deep Search for: ${query}`);

  try {
    // Check cache
    const cached = SEARCH_CACHE.get(tickerSymbol);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      log(ServiceName.RETRIEVER, 'TICKER_SCRAPE', `Returning ${cached.data.length} cached deep search results for ${tickerSymbol}`);
      return cached.data;
    }

    // 1. Google News Search RSS (Professional Query)
    const googleUrl = `https://news.google.com/rss/search?q=%22${tickerSymbol}%22+stock+market+finance+analysis&hl=en-US&gl=US&ceid=US:en`;
    
    // 2. Yahoo Finance Ticker RSS (Official Headlines)
    const yahooRssUrl = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${tickerSymbol}&region=US&lang=en-US`;
    
    log(ServiceName.RETRIEVER, 'TICKER_SCRAPE', `Fetching Google RSS, Yahoo RSS, Yahoo Lib, and Finnhub for ${query}...`);

    const [googleFeed, rssFeed, libResult, finnhubItems] = await Promise.all([
      parser.parseURL(googleUrl).catch(() => ({ items: [] })),
      parser.parseURL(yahooRssUrl).catch(() => ({ items: [] })),
      yf.search(query).catch(() => ({ news: [] })),
      scrapeFinnhubTicker(tickerSymbol)
    ]);
    
    log(ServiceName.RETRIEVER, 'TICKER_SCRAPE', `Results - Google: ${googleFeed.items?.length || 0}, Yahoo RSS: ${rssFeed.items?.length || 0}, Yahoo Lib: ${libResult.news?.length || 0}, Finnhub: ${finnhubItems.length}`);

    const googleItems = (googleFeed.items || []).map((item: any, index: number) => {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      // Use MD5 hash of full link for absolute uniqueness
      const linkHash = crypto.createHash('md5').update(item.link || '').digest('hex');
      return {
        id: `ticker-google-${linkHash}`,
        title: item.title,
        link: item.link,
        source: 'Deep Intelligence',
        category: tagNewsItem(item.title || ''),
        tags: getNewsTags(item.title || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate)
      };
    });

    const rssItems = (rssFeed.items || []).map((item: any, index: number) => {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      const linkHash = crypto.createHash('md5').update(item.link || '').digest('hex');
      return {
        id: `ticker-rss-${linkHash}`,
        title: item.title,
        link: item.link,
        source: 'Market Ticker',
        category: tagNewsItem(item.title || ''),
        tags: getNewsTags(item.title || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate)
      };
    });

    const libItems = (libResult.news || []).map((n: any, index: number) => {
      const pubDate = n.providerPublishTime ? new Date(n.providerPublishTime) : new Date();
      const linkHash = crypto.createHash('md5').update(n.link || '').digest('hex');
      return {
        id: `ticker-lib-${linkHash}`,
        title: n.title,
        link: n.link,
        source: 'Market Ticker',
        category: tagNewsItem(n.title || ''),
        tags: getNewsTags(n.title || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate)
      };
    });

    // Combine and deduplicate (Prioritize results with better sources)
    const combined = [...finnhubItems, ...libItems, ...rssItems, ...googleItems];
    const uniqueMap = new Map();
    
    combined.forEach(item => {
      // Normalize title for deduplication (lowercase, alphanumeric only)
      const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
      if (!uniqueMap.has(normTitle)) {
        uniqueMap.set(normTitle, item);
      }
    });

    const finalResults = Array.from(uniqueMap.values());

    // 4. STRICT RELEVANCY FILTER
    // Only keep items that mention the ticker or its common aliases in the title
    const TICKER_ALIASES: Record<string, string[]> = {
      'META': ['facebook', 'meta', 'instagram', 'zuckerberg'],
      'AAPL': ['apple', 'iphone', 'macbook', 'ipad'],
      'TSLA': ['tesla', 'musk', 'spacex', 'cybertruck'],
      'AMZN': ['amazon', 'aws', 'bezos'],
      'MSFT': ['microsoft', 'windows', 'azure', 'nadella'],
      'GOOGL': ['google', 'alphabet', 'youtube', 'pichai'],
      'NVDA': ['nvidia', 'geforce', 'gpu', 'h100', 'blackwell'],
      'BTC-USD': ['bitcoin', 'btc', 'crypto'],
      'ETH-USD': ['ethereum', 'eth', 'crypto'],
      'SOL-USD': ['solana', 'sol', 'crypto']
    };

    const relevantResults = finalResults.filter(item => {
      const lowerTitle = item.title.toLowerCase();
      const lowerSymbol = tickerSymbol.toLowerCase();
      
      // 1. Direct match with ticker symbol (e.g., "META")
      if (lowerTitle.includes(lowerSymbol)) return true;
      
      // 2. Match with common Name/Alias (e.g., "Facebook")
      const aliases = TICKER_ALIASES[tickerSymbol] || [];
      if (aliases.some(alias => lowerTitle.includes(alias))) return true;
      
      // 3. Fallback: If it's a 3-5 char ticker and we found a $TICKER match in tags
      if (item.tags && item.tags.includes(tickerSymbol)) return true;

      return false;
    });

    // Sort by isoDate DESC
    relevantResults.sort((a: any, b: any) => new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime());
    
    log(ServiceName.RETRIEVER, 'TICKER_SCRAPE', `Deep Search complete for ${query}. Raw: ${finalResults.length}, Relevant: ${relevantResults.length}`);
    
    // Save to Cache
    SEARCH_CACHE.set(tickerSymbol, { data: relevantResults, timestamp: Date.now() });
    
    return relevantResults;
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'TICKER_ERROR', `Error in Hybrid Ticker Search for ${symbol}: ${error.message}`);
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
