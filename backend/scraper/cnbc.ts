import Parser from 'rss-parser';
import axios from 'axios';

const parser = new Parser();

export async function scrapeCNBC(): Promise<any[]> {
  try {
    // CNBC Finance RSS Feed with Browser-like User-Agent to avoid blocking
    const url = 'https://www.cnbc.com/id/10000664/device/rss/rss.html';
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml'
      },
      timeout: 10000
    });

    const feed = await parser.parseString(response.data);
    
    return feed.items.map((item, index) => ({
      id: `cnbc-${index}-${Date.now()}`,
      title: item.title,
      link: item.link,
      source: 'CNBC',
      timestamp: item.pubDate ? new Date(item.pubDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'Just now'
    }));
  } catch (error: any) {
    console.error('Error scraping CNBC:', error.message);
    return [];
  }
}
