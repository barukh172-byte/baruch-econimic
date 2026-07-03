import { useEffect, useMemo, useState, useCallback } from 'react';
import { TrendingUp, Globe, LayoutGrid, Cpu, Landmark, Bitcoin } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, type NewsCategory } from './store/useStore';

import LiveNewsFeed from './components/LiveNewsFeed';
import MarketDashboard from './components/MarketDashboard';
import PodcastPlayer from './components/PodcastPlayer';
import Disclaimer from './components/Disclaimer';

// Types
interface NewsItem {
  id: string;
  source: string;
  title: string;
  link: string;
  category?: string;
  tags?: string[];
  timestamp?: string;
  isoDate?: string;
}

const TICKER_MAP: Record<string, string> = {
  'apple': 'AAPL', 'iphone': 'AAPL', 'microsoft': 'MSFT', 'windows': 'MSFT',
  'nvidia': 'NVDA', 'tesla': 'TSLA', 'musk': 'TSLA', 'google': 'GOOGL',
  'alphabet': 'GOOGL', 'amazon': 'AMZN', 'meta': 'META', 'facebook': 'META',
  'bitcoin': 'BTC-USD', 'btc': 'BTC-USD', 'ethereum': 'ETH-USD', 'eth': 'ETH-USD',
  'solana': 'SOL-USD', 'sol': 'SOL-USD', 'goldman': 'GS'
};

// API Functions
const fetchNewsApi = async (): Promise<{ data: NewsItem[], hasMore: boolean }> => {
  const { data } = await axios.get('/api/news');
  return { data: data.data, hasMore: data.hasMore };
};


const generatePodcastApi = async (): Promise<string> => {
  const { data } = await axios.post('/api/podcast');
  return data.audioUrl;
};

function App() {
  const theme = useStore((state) => state.theme);
  const activeTab = useStore((state) => state.activeTab);
  const setActiveTab = useStore((state) => state.setActiveTab);
  const searchQuery = useStore((state) => state.searchQuery);
  const setDeepScanning = useStore((state) => state.setDeepScanning);
  const setTickerNews = useStore((state) => state.setTickerNews);
  const tickerNews = useStore((state) => state.tickerNews);

  // 1. LOCAL STATE
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [tickerHasMore, setTickerHasMore] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  // 2. DERIVED STATE
  const detectedTicker = useMemo(() => {
    let q = searchQuery.toLowerCase().trim();
    if (!q) return null;
    const hebrewKeywords = ['מניה', 'שער', 'חדשות', 'טיקר', 'קריפטו', 'מחיר'];
    hebrewKeywords.forEach(kw => { q = q.replace(kw, '').trim(); });
    if (!q) return null;
    for (const [name, ticker] of Object.entries(TICKER_MAP)) {
      if (q === name || q.includes(name)) return ticker;
    }
    if (/^[a-z0-9.-]{2,10}$/.test(q)) return q.toUpperCase();
    return null;
  }, [searchQuery]);

  const filteredNews = useMemo(() => {
    const uniqueMap = new Map();
    newsList.forEach(item => uniqueMap.set(item.id, item));
    tickerNews.forEach(item => uniqueMap.set(item.id, item));
    const uniqueList = Array.from(uniqueMap.values()) as NewsItem[];

    let q = searchQuery.toLowerCase().trim();
    const hebrewKeywords = ['מניה', 'שער', 'חדשות', 'טיקר', 'קריפטו', 'מחיר'];
    hebrewKeywords.forEach(kw => { q = q.replace(kw, '').trim(); });

    return uniqueList.filter((item) => {
      const matchesTab = activeTab === 'All' || item.category === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;

      const isFromDeepScan = tickerNews.some(tn => tn.link === item.link || tn.id === item.id);
      if (isFromDeepScan) return true;

      const searchableTitle = item.title.toLowerCase();
      const searchableSource = item.source.toLowerCase();
      const matchesText = searchableTitle.includes(q) || searchableSource.includes(q);
      const matchesTicker = detectedTicker && searchableTitle.includes(detectedTicker.toLowerCase());

      return matchesText || matchesTicker;
    }).sort((a, b) => {
      const qLower = q.toLowerCase();
      const aExact = a.title.toLowerCase().includes(qLower);
      const bExact = b.title.toLowerCase().includes(qLower);
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      const aIsDeep = a.source?.toLowerCase().includes('deep') || a.source?.toLowerCase().includes('ticker');
      const bIsDeep = b.source?.toLowerCase().includes('deep') || b.source?.toLowerCase().includes('ticker');
      if (aIsDeep && !bIsDeep) return -1;
      if (!aIsDeep && bIsDeep) return 1;

      return new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime();
    });
  }, [newsList, tickerNews, detectedTicker, activeTab, searchQuery]);

  // 3. CALLBACKS
  const fetchMoreNews = useCallback(async () => {
    if (isFetchingMore) return;
    setIsFetchingMore(true);

    try {
      if (searchQuery.trim().length > 2) {
        if (!tickerHasMore) return;
        const q = searchQuery.toLowerCase().trim();
        const targetQuery = detectedTicker || q;
        const offset = tickerNews.length;

        const { data } = await axios.get(`/api/news/ticker/${targetQuery}`, { params: { offset, limit: 20 } });
        if (data.data && data.data.length > 0) {
          setTickerNews([...tickerNews, ...data.data]);
          setTickerHasMore(data.hasMore);
        } else {
          setTickerHasMore(false);
        }
      } else {
        if (!hasMore) return;
        const offset = newsList.length;
        const { data } = await axios.get('/api/news', { params: { offset, limit: 20 } });
        if (data.data && data.data.length > 0) {
          setNewsList(prev => {
            const combined = [...prev, ...data.data];
            const unique = Array.from(new Map(combined.map(item => [item.link, item])).values());
            return unique;
          });
          setHasMore(data.hasMore);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error('Failed to fetch more news:', error);
    } finally {
      setIsFetchingMore(false);
    }
  }, [newsList.length, tickerNews, searchQuery, detectedTicker, isFetchingMore, hasMore, tickerHasMore, setTickerNews]);

  // 4. QUERIES
  const { data: initialResponse, isLoading: loadingNews } = useQuery({
    queryKey: ['news-initial'],
    queryFn: fetchNewsApi,
    refetchInterval: 60000,
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });

  const { data: audioUrl = '', mutate: mutatePodcast, isPending: loadingPodcast } = useMutation({
    mutationFn: generatePodcastApi,
  });

  // 5. EFFECTS
  useEffect(() => {
    if (initialResponse) {
      setNewsList(prev => {
        const combined = [...initialResponse.data, ...prev];
        const unique = Array.from(new Map(combined.map(item => [item.link, item])).values());
        return unique;
      });
      setHasMore(initialResponse.hasMore);
    }
  }, [initialResponse]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length <= 2) {
      setTickerNews([]);
      setTickerHasMore(false);
      setDeepScanning(false);
      return;
    }

    // Auto-switch tab to prevent search results from hiding
    if (activeTab !== 'All') {
      setActiveTab('All');
    }

    setTickerNews([]);
    setTickerHasMore(false);
    setDeepScanning(true);

    const targetQuery = detectedTicker || q;
    const handler = setTimeout(() => {
      let active = true;
      axios.get(`/api/news/ticker/${targetQuery}`, { params: { offset: 0, limit: 20 } })
        .then(({ data }) => {
          if (active) {
            setTickerNews(data.data);
            setTickerHasMore(data.hasMore);
            setDeepScanning(false);
          }
        })
        .catch(() => { if (active) { setTickerHasMore(false); setDeepScanning(false); } });
      return () => { active = false; };
    }, 500);

    return () => clearTimeout(handler);
  }, [detectedTicker, searchQuery, activeTab, setActiveTab, setDeepScanning, setTickerNews]);

  const categories: { id: NewsCategory; icon: any; label: string }[] = [
    { id: 'All', icon: Globe, label: 'Full Feed' },
    { id: 'Markets', icon: LayoutGrid, label: 'Markets' },
    { id: 'Sectors', icon: Landmark, label: 'Sectors' },
    { id: 'Stocks', icon: Cpu, label: 'Stocks' },
    { id: 'Crypto', icon: Bitcoin, label: 'Crypto' },
  ];

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-[var(--color-background)] text-slate-100' : 'bg-slate-50 text-slate-900'} flex flex-col font-sans relative overflow-hidden transition-colors duration-500`}>
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      <header className={`border-b ${theme === 'dark' ? 'border-slate-800/80 bg-slate-900/50' : 'border-slate-200 bg-white/50'} backdrop-blur-xl sticky top-0 z-50 transition-colors duration-500`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <motion.div whileHover={{ rotate: 180 }} transition={{ duration: 0.5 }} className="bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-900 p-1.5 rounded-lg shadow-lg shadow-teal-500/20">
              <TrendingUp size={24} />
            </motion.div>
            <h1 className="text-xl font-bold tracking-tight">
              <span className="premium-gradient-text">FinPulse</span> Global
            </h1>
          </div>

        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full z-10 flex flex-col gap-6">
        <AnimatePresence mode="wait">
          <motion.div key="dashboard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className={`p-1.5 rounded-2xl flex items-center gap-1 overflow-x-auto no-scrollbar ${theme === 'dark' ? 'bg-slate-900/80 border border-slate-800' : 'bg-white border border-slate-200 shadow-sm'}`}>
              {categories.map((cat) => (
                <button key={cat.id} onClick={() => setActiveTab(cat.id)} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-300 ${activeTab === cat.id ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-900 shadow-lg shadow-teal-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}>
                  <cat.icon size={16} /> {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MarketDashboard />
              <LiveNewsFeed
                news={filteredNews}
                loading={loadingNews}
                hasMore={searchQuery && searchQuery.length > 2 ? tickerHasMore : hasMore}
                onLoadMore={fetchMoreNews}
                isFetchingMore={isFetchingMore}
              />
            </div>

            <PodcastPlayer audioUrl={audioUrl} loading={loadingPodcast} onGenerate={() => mutatePodcast()} />
            <Disclaimer />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className={`border-t ${theme === 'dark' ? 'border-slate-800/80 bg-slate-900/50' : 'border-slate-200 bg-white/50'} mt-auto py-6 z-10 transition-colors duration-500`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-sm">© 2026 FinPulse Global. All rights reserved.</p>
          <div className="flex items-center gap-2 text-slate-600 text-sm font-medium">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Terminal Operational
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
