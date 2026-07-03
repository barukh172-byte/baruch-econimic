import React from 'react';
import { ExternalLink, Clock, Search, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';

interface NewsItem {
  id: string;
  source: string;
  title: string;
  link: string;
  category?: string;
  tags?: string[];
  timestamp?: string;
}

interface LiveNewsFeedProps {
  news: NewsItem[];
  loading: boolean;
  hasMore?: boolean;
  isFetchingMore?: boolean;
  onLoadMore?: () => void;
}

const LiveNewsFeed: React.FC<LiveNewsFeedProps> = ({
  news,
  loading,
  hasMore = false,
  onLoadMore,
  isFetchingMore = false
}) => {
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Infinite Scroll Observer
  React.useEffect(() => {
    if (!hasMore || !onLoadMore || isFetchingMore) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        onLoadMore();
      }
    }, {
      root: containerRef.current,
      threshold: 0.1,
      rootMargin: '150px' // Fetch earlier for smoother experience
    });

    if (sentinelRef.current) {
      observer.observe(sentinelRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, onLoadMore, isFetchingMore, news.length]); // Added news.length to re-trigger if needed

  const searchQuery = useStore((state) => state.searchQuery);
  const setSearchQuery = useStore((state) => state.setSearchQuery);
  const isDeepScanning = useStore((state) => state.isDeepScanning);
  const clearSearch = useStore((state) => state.clearSearch);
  const activeTab = useStore((state) => state.activeTab);

  // Scroll Reset: When tab changes or news is cleared, scroll back to top
  React.useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [activeTab, searchQuery]);

  return (
    <div className="glass-card p-6 h-[550px] flex flex-col relative overflow-hidden">
      <AnimatePresence>
        {isDeepScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-teal-500/5 pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          Live Market Feed
        </h2>

        <div className="relative group flex-grow max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-teal-500 transition-colors" size={16} />
          <input
            type="text"
            placeholder="Search symbol (e.g. nvda) or company..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl py-2 pl-10 pr-10 text-sm text-slate-200 focus:outline-none focus:border-teal-500/50 transition-all placeholder:text-slate-600"
          />
          {searchQuery && (
            <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Deep Scan Status Indicator from Main Branch */}
      <AnimatePresence>
        {isDeepScanning && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mb-4 overflow-hidden"
          >
            <div className="bg-teal-500/10 border border-teal-500/20 rounded-lg p-3 flex items-center gap-3">
              <Loader2 className="animate-spin text-teal-500" size={18} />
              <p className="text-xs font-medium text-teal-400 animate-pulse">
                Unified Engine: Mapping query and performing full market scan...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={containerRef} className="overflow-y-auto pr-2 flex-grow space-y-4 custom-scrollbar">
        {loading && news.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="animate-spin text-teal-500" size={32} />
          </div>
        ) : news.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-slate-400 text-center py-10 border border-dashed border-slate-800 rounded-xl">
            <p>No news found for this criteria.</p>
          </motion.div>
        ) : (
          <>
            {news.map((item) => {
              const isDeep = item.source === 'Deep Intelligence' || item.source === 'Market Ticker';
              return (
                <motion.a
                  key={item.id}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block group"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  whileHover={{ x: 4 }}
                >
                  <div className={`p-4 rounded-xl transition-all duration-300 shadow-sm relative overflow-hidden border ${isDeep
                      ? 'bg-slate-800/60 border-teal-500/30 ring-1 ring-teal-500/10'
                      : 'bg-slate-800/40 hover:bg-slate-700/60 border-slate-700/30'
                    }`}>
                    {/* Zap Icon from Main Branch */}
                    {isDeep && (
                      <div className="absolute top-0 right-0 p-2 opacity-30">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-teal-400">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex gap-2">
                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${isDeep ? 'bg-teal-500 text-slate-900 border-teal-400 font-black' : 'bg-teal-500/20 text-teal-300 border-teal-500/20'
                          }`}>
                          {item.source}
                          <ExternalLink size={8} className="opacity-60" />
                        </span>
                        {item.category && (
                          <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/20">
                            {item.category}
                          </span>
                        )}
                      </div>
                      {item.timestamp && (
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock size={11} /> {item.timestamp}
                        </span>
                      )}
                    </div>
                    <h3 className={`text-sm font-medium transition-colors leading-snug pr-6 relative ${isDeep ? 'text-teal-100 group-hover:text-teal-400' : 'text-slate-200 group-hover:text-teal-400'
                      }`}>
                      {item.title}
                      <ExternalLink size={12} className="absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition-opacity text-teal-500" />
                    </h3>

                    {/* Dynamic Tags/Segmentation */}
                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-700/30">
                        {item.tags.map((tag, i) => (
                          <span
                            key={i}
                            className={`text-[9px] uppercase tracking-tighter font-black px-1.5 py-0.5 rounded-sm border ${tag.length <= 5
                                ? 'bg-teal-500/10 text-teal-400 border-teal-500/20' // Ticker style
                                : 'bg-slate-700/50 text-slate-300 border-slate-600/50' // Sector style
                              }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.a>
              );
            })}

            {/* Infinite Scroll Sentinel - Enlarged for flawless detection */}
            <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center mt-2 border border-slate-800/20 bg-slate-900/10 rounded-xl rounded-xl">
               {hasMore && !isFetchingMore && (
                 <div className="w-1.5 h-1.5 bg-teal-500/30 rounded-full animate-ping" />
               )}
            </div>

            {/* Loaders & Manual Load More Button as Fallback */}
            {isFetchingMore ? (
              <div className="flex flex-col items-center py-6 gap-2">
                <Loader2 className="animate-spin text-teal-500" size={24} />
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Retrieving archive...</p>
              </div>
            ) : hasMore ? (
              <div className="flex justify-center py-4">
                <button 
                  onClick={() => onLoadMore && onLoadMore()}
                  className="px-6 py-2 bg-slate-800/80 hover:bg-teal-500/20 border border-slate-700 hover:border-teal-500/50 rounded-full text-[10px] text-slate-400 hover:text-teal-400 font-black uppercase tracking-widest transition-all backdrop-blur-sm"
                >
                  Load More Results
                </button>
              </div>
            ) : null}

            {!hasMore && news.length > 0 && (
              <div className="flex flex-col items-center py-10 border-t border-slate-800/50 mt-6 gap-3">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">End of intelligence archive</p>
                <div className="flex flex-col items-center gap-1.5 opacity-40 grayscale hover:grayscale-0 transition-all">
                  <p className="text-[9px] text-slate-400 font-medium">Data provided by official RSS feeds and API partners</p>
                  <div className="flex gap-4 text-[9px] font-bold text-slate-500 uppercase">
                    <span>Yahoo Finance</span>
                    <span>CNBC</span>
                    <span>MarketWatch</span>
                    <span>Finnhub</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default LiveNewsFeed;
