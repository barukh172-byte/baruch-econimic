import Parser from 'rss-parser';

const parser = new Parser();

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
    const results: any[] = [];
    
    // Fetch all categories in parallel
    const categoryEntries = Object.entries(BATCHES);
    const feedPromises = categoryEntries.map(([category, tickers]) => {
      const url = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${tickers.join(',')}&region=US&lang=en-US`;
      return parser.parseURL(url).then(feed => ({ category, items: feed.items }));
    });

    const categories = await Promise.all(feedPromises);

    for (const { category, items } of categories) {
      items.forEach((item, index) => {
        results.push({
          id: `yahoo-${category.toLowerCase()}-${index}-${Date.now()}`,
          title: item.title,
          link: item.link,
          source: 'Yahoo Finance',
          category: category, // Used for frontend filtering
          timestamp: item.pubDate ? new Date(item.pubDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'Just now'
        });
      });
    }
    
    return results;
  } catch (error: any) {
    console.error('Error scraping Yahoo Finance:', error.message);
    return [];
  }
}
