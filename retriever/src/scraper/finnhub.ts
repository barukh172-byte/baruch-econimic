import axios from 'axios';
import { log, ServiceName } from '../utils/logger';
import { getNewsTags, tagNewsItem } from '../utils/tagger';
import crypto from 'crypto';

export async function scrapeFinnhub(): Promise<any[]> {
  try {
    const apiKey = process.env.FINNHUB_API_KEY;
    if (!apiKey) {
      log(ServiceName.RETRIEVER, 'FINNHUB_ERROR', 'Missing FINNHUB_API_KEY in environment');
      return [];
    }

    log(ServiceName.RETRIEVER, 'FINNHUB', 'Starting Finnhub crypto news poll...');
    
    // Fetch specifically the 'crypto' category as requested
    const url = `https://finnhub.io/api/v1/news?category=crypto&token=${apiKey}`;
    
    const response = await axios.get(url, { timeout: 10000 });
    const items = response.data;

    if (!Array.isArray(items)) {
      log(ServiceName.RETRIEVER, 'FINNHUB_ERROR', 'Unexpected response format from Finnhub');
      return [];
    }

    return items.map((item: any) => {
      // Unix timestamp to Date object
      const pubDate = new Date(item.datetime * 1000);
      
      return {
        id: `fh-${item.id}`,
        title: item.headline,
        link: item.url,
        source: item.source || 'Finnhub',
        category: 'Crypto', // Hardcoded as this is a specialized crypto fetch
        tags: getNewsTags(item.headline || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate),
        summary: item.summary
      };
    });
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'FINNHUB_ERROR', `Error fetching from Finnhub: ${error.message}`);
    return [];
  }
}

export async function scrapeFinnhubTicker(symbol: string): Promise<any[]> {
  try {
    const apiKey = process.env.FINNHUB_API_KEY;
    if (!apiKey) return [];

    // Finnhub requires dates for company news. Let's fetch the last 7 days.
    const toDate = new Date();
    const fromDate = new Date();
    fromDate.setDate(toDate.getDate() - 7);
    
    const fromStr = fromDate.toISOString().split('T')[0];
    const toStr = toDate.toISOString().split('T')[0];

    const url = `https://finnhub.io/api/v1/company-news?symbol=${symbol.toUpperCase()}&from=${fromStr}&to=${toStr}&token=${apiKey}`;
    
    const response = await axios.get(url, { timeout: 10000 });
    const items = response.data;

    if (!Array.isArray(items)) return [];

    return items.map((item: any) => {
      const pubDate = new Date(item.datetime * 1000);
      const linkHash = crypto.createHash('md5').update(item.url || '').digest('hex');
      return {
        id: `ticker-finnhub-${linkHash}`,
        title: item.headline,
        link: item.url,
        source: item.source || 'Finnhub',
        category: tagNewsItem(item.headline || ''),
        tags: getNewsTags(item.headline || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate),
        summary: item.summary
      };
    });
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'FINNHUB_ERROR', `Ticker fetch failed for ${symbol}: ${error.message}`);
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
