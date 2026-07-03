import Parser from 'rss-parser';

const parser = new Parser();

export async function scrapeTickerNews(symbol: string): Promise<any[]> {
  try {
    const query = symbol.toUpperCase();
    
    // 1. Google News Search RSS (Professional Query)
    // Refined to include 'stock', 'finance', 'market analysis' to avoid general noise
    const googleUrl = `https://news.google.com/rss/search?q=%22${query}%22+stock+market+finance+analysis&hl=en-US&gl=US&ceid=US:en`;
    
    // 2. Yahoo Finance Ticker RSS (Direct Official Headlines)
    const yahooUrl = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${query}&region=US&lang=en-US`;
    
    const [googleFeed, yahooFeed] = await Promise.all([
      parser.parseURL(googleUrl),
      parser.parseURL(yahooUrl)
    ]).catch(err => {
      console.warn(`Partial failure in Deep Search for ${query}:`, err.message);
      return [ { items: [] }, { items: [] } ];
    });
    
    const googleItems = googleFeed.items.map((item, index) => ({
      id: `ticker-google-${query}-${index}-${Date.now()}`,
      title: item.title,
      link: item.link,
      source: 'Deep Intelligence', // Branded source
      category: 'Stocks',
      timestamp: item.pubDate ? new Date(item.pubDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'Deep Search'
    }));

    const yahooItems = yahooFeed.items.map((item, index) => ({
      id: `ticker-yahoo-${query}-${index}-${Date.now()}`,
      title: item.title,
      link: item.link,
      source: 'Market Ticker', // Branded source
      category: 'Stocks',
      timestamp: item.pubDate ? new Date(item.pubDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'Deep Search'
    }));

    // Combine and deduplicate by title/link
    const combined = [...yahooItems, ...googleItems];
    const unique = Array.from(new Map(combined.map(i => [i.link, i])).values());
    
    // Limit to top 50 highly relevant intelligence items
    return unique.slice(0, 50);
  } catch (error: any) {
    console.error(`Error in Deep Ticker Search for ${symbol}:`, error.message);
    return [];
  }
}
