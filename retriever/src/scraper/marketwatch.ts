import Parser from 'rss-parser';
import axios from 'axios';
import { log, ServiceName } from '../utils/logger';
import { getNewsTags, tagNewsItem } from '../utils/tagger';
import crypto from 'crypto';

const parser = new Parser();

export async function scrapeMarketWatch(): Promise<any[]> {
  try {
    log(ServiceName.RETRIEVER, 'MARKETWATCH', 'Starting MarketWatch scraping...');
    const url = 'https://www.marketwatch.com/rss/topstories';
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml'
      },
      timeout: 10000
    });

    const feed = await parser.parseString(response.data);
    
    return feed.items.map((item, index) => {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      const linkHash = crypto.createHash('md5').update(item.link || '').digest('hex');
      return {
        id: `marketwatch-${linkHash}`,
        title: item.title,
        link: item.link,
        source: 'MarketWatch',
        category: tagNewsItem(item.title || ''),
        tags: getNewsTags(item.title || ''),
        isoDate: pubDate.toISOString(),
        timestamp: formatTimestamp(pubDate)
      };
    });
  } catch (error: any) {
    log(ServiceName.RETRIEVER, 'MARKETWATCH_ERROR', `Error scraping MarketWatch: ${error.message}`);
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
