/**
 * Smart Tagger Utility
 * Categorizes news headlines and maps company names to tickers.
 */

export type NewsCategory = 'All' | 'Markets' | 'Sectors' | 'Stocks' | 'Crypto';

const TICKER_MAP: Record<string, string> = {
  // Megacaps & Tech
  'apple': 'AAPL', 'iphone': 'AAPL', 'macbook': 'AAPL',
  'microsoft': 'MSFT', 'windows': 'MSFT', 'azure': 'MSFT',
  'nvidia': 'NVDA', 'geforce': 'NVDA', 'gpu': 'NVDA',
  'tesla': 'TSLA', 'musk': 'TSLA', 'spacex': 'TSLA',
  'google': 'GOOGL', 'alphabet': 'GOOGL', 'youtube': 'GOOGL',
  'amazon': 'AMZN', 'aws': 'AMZN',
  'meta': 'META', 'facebook': 'META', 'instagram': 'META',
  'netflix': 'NFLX',
  // Finance
  'goldman': 'GS', 'morgan stanley': 'MS', 'jpmorgan': 'JPM', 'jpm': 'JPM',
  'berkshire': 'BRK-B', 'buffett': 'BRK-B',
  // Chips
  'intel': 'INTC', 'amd': 'AMD', 'tsmc': 'TSM', 'arm': 'ARM',
  // Crypto
  'bitcoin': 'BTC-USD', 'btc': 'BTC-USD',
  'ethereum': 'ETH-USD', 'eth': 'ETH-USD',
  'solana': 'SOL-USD', 'sol': 'SOL-USD',
  'doge': 'DOGE-USD', 'dogecoin': 'DOGE-USD',
  'binance': 'BNB-USD', 'ripple': 'XRP-USD', 'xrp': 'XRP-USD',
  'cardano': 'ADA-USD', 'ada': 'ADA-USD',
  'polkadot': 'DOT-USD', 'dot': 'DOT-USD'
};

const KEYWORDS: Record<Exclude<NewsCategory, 'All'>, string[]> = {
  Crypto: [
    'crypto', 'bitcoin', 'btc', 'eth', 'ethereum', 'solana', 'sol', 'doge', 'binance', 
    'coinbase', 'ledger', 'ripple', 'xrp', 'blockchain', 'halving', 'mining', 'cryptocurrency', 'defi', 'nft'
  ],
  Stocks: [
    'apple', 'aapl', 'msft', 'microsoft', 'meta', 'facebook', 'nvda', 'nvidia', 
    'tsla', 'tesla', 'amzn', 'amazon', 'goog', 'google', 'alphabet', 'stock', 
    'shares', 'earnings', 'ipo', 'dividend', 'ceo', 'revenue', 'quarterly', 'guidance', 'buyback'
  ],
  Sectors: [
    'fintech', 'banking', 'healthcare', 'pharma', 'semiconductor', 'utilities', 
    'real estate', 'housing', 'retail', 'consumer', 'industrial', 'energy', 'oil', 'gas', 'commodity'
  ],
  Markets: [
    'fed', 'federal reserve', 'interest rates', 'inflation', 'cpi', 'gdp', 'recession', 
    'treasuries', 'yield', 's&p', 'nasdaq', 'dow jones', 'spy', 'qqq', 'market', 
    'wall street', 'analyst', 'forecast', 'economy', 'central bank', 'monetary', 'yield curve'
  ]
};

/**
 * Maps a lowercase query string to a high-probability ticker symbol.
 */
export function mapQueryToTicker(query: string): string | null {
  const lower = query.trim().toLowerCase();
  
  // Direct Ticker detection (3-5 letters)
  if (/^[a-z]{3,5}$/.test(lower) && !KEYWORDS.Markets.includes(lower)) {
    return lower.toUpperCase();
  }
  
  // Check our mapping table
  for (const [key, ticker] of Object.entries(TICKER_MAP)) {
    if (lower === key || lower.includes(key)) {
      return ticker;
    }
  }
  
  return null;
}

export function tagNewsItem(title: string, currentCategory?: string): string {
  const lowerTitle = title.toLowerCase();
  
  if (currentCategory && Object.keys(KEYWORDS).includes(currentCategory)) {
    return currentCategory;
  }

  for (const [category, keywords] of Object.entries(KEYWORDS)) {
    if (keywords.some(word => lowerTitle.includes(word))) {
      return category;
    }
  }

  return 'Markets';
}

/**
 * Returns a list of specific tags (Tickers and Sectors) for UI badges.
 */
export function getNewsTags(title: string): string[] {
  const lowerTitle = title.toLowerCase();
  const tags: Set<string> = new Set();

  // 1. Extract Tickers from TITLES
  for (const [name, ticker] of Object.entries(TICKER_MAP)) {
    // Exact word match or inclusion of major name
    if (lowerTitle.includes(name)) {
      tags.add(ticker);
    }
  }
  
  // Also look for $(TICKER) format
  const tickerRegex = /\$([A-Z]{1,5})\b/g;
  let match;
  while ((match = tickerRegex.exec(title)) !== null) {
    tags.add(match[1]);
  }

  // 2. Extract Sectors
  const SECTOR_KEYWORDS: Record<string, string[]> = {
    'Energy': ['oil', 'gas', 'energy', 'solar', 'crude'],
    'Tech': ['ai', 'semiconductor', 'software', 'chip', 'cloud', 'digital'],
    'Finance': ['bank', 'fed', 'rates', 'fintech', 'investment'],
    'Crypto': ['bitcoin', 'crypto', 'blockchain', 'btc', 'eth'],
    'Health': ['pharma', 'biotech', 'healthcare', 'medical'],
    'Consumer': ['retail', 'consumer', 'spending', 'shopping']
  };

  for (const [sector, keywords] of Object.entries(SECTOR_KEYWORDS)) {
    if (keywords.some(word => lowerTitle.includes(word))) {
      tags.add(sector);
    }
  }

  return Array.from(tags).slice(0, 3); // Max 3 tags per item
}
