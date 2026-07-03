import Parser from 'rss-parser';
import axios from 'axios';

const parser = new Parser();

export async function scrapeMarketWatch(): Promise<any[]> {
  try {
    // MarketWatch Top Stories RSS Feed with Browser-like User-Agent
    const url = 'https://www.marketwatch.com/rss/topstories';
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml'
      },
      timeout: 10000
    });

    const feed = await parser.parseString(response.data);
    
    return feed.items.map((item, index) => ({
      id: `marketwatch-${index}-${Date.now()}`,
      title: item.title,
      link: item.link,
      source: 'MarketWatch',
      timestamp: item.pubDate ? new Date(item.pubDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'Just now'
    }));
  } catch (error: any) {
    console.error('Error scraping MarketWatch:', error.message);
    return [];
  }
}
