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
    'coinbase', 'ledger', 'ripple', 'xrp', 'blockchain', 'halving', 'mining'
  ],
  Stocks: [
    'apple', 'aapl', 'msft', 'microsoft', 'meta', 'facebook', 'nvda', 'nvidia', 
    'tsla', 'tesla', 'amzn', 'amazon', 'goog', 'google', 'alphabet', 'stock', 
    'shares', 'earnings', 'ipo', 'dividend', 'ceo', 'revenue'
  ],
  Markets: [
    'fed', 'federal reserve', 'interest rates', 'inflation', 'cpi', 'gdp', 'recession', 
    'treasuries', 'yield', 's&p', 'nasdaq', 'dow jones', 'spy', 'qqq', 'market', 
    'wall street', 'analyst', 'forecast', 'economy'
  ],
  Sectors: [
    'energy', 'oil', 'gas', 'fintech', 'bank', 'banking', 'healthcare', 'pharma', 
    'retail', 'consumer', 'real estate', 'housing', 'semiconductor', 'utilities'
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
