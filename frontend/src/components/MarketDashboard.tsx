import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity, RefreshCcw } from 'lucide-react';
import { useStore } from '../store/useStore';

interface MarketTicker {
  id: string;
  name: string;
  symbol: string;
  price: string;
  changePercent: string;
  isUp: boolean;
}

const TICKER_ICONS: Record<string, { label: string; color: string }> = {
  'SPY': { label: '500', color: '#ef4444' },
  'QQQ': { label: '100', color: '#3b82f6' },
  'DIA': { label: 'DOW', color: '#f59e0b' },
  'IWM': { label: '2K', color: '#8b5cf6' },
  'MAGS': { label: 'M7', color: '#ec4899' },
  'BTC-USD': { label: '₿', color: '#f97316' },
  'ETH-USD': { label: 'Ξ', color: '#6366f1' },
};

const fetchMarketData = async (): Promise<MarketTicker[]> => {
  const { data } = await axios.get('/api/market/indices');
  return data.data;
};

const MarketDashboard = () => {
  const theme = useStore((state) => state.theme);
  
  const { data: indices = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['market-indices'],
    queryFn: fetchMarketData,
    refetchInterval: 60000,
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });

  return (
    <div className={`rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'} backdrop-blur-xl p-4 shadow-xl relative overflow-hidden`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-teal-500/10 text-teal-400">
            <Activity size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold leading-none">Market Indices</h2>
            <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wider font-semibold">Real-Time</p>
          </div>
        </div>
        <button 
          onClick={() => refetch()}
          disabled={isLoading || isRefetching}
          className={`p-1.5 rounded-md transition-all ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-500' : 'hover:bg-slate-50 text-slate-400'}`}
        >
          <RefreshCcw size={14} className={isLoading || isRefetching ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Index List */}
      <div className="flex flex-col">
        {isLoading ? (
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className={`h-12 animate-pulse ${theme === 'dark' ? 'bg-slate-800/30' : 'bg-slate-100'} mb-1 rounded-lg`}></div>
          ))
        ) : (
          indices.map((ticker, index) => {
            const icon = TICKER_ICONS[ticker.id] || { label: '?', color: '#94a3b8' };

            return (
              <motion.div
                key={ticker.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
                className={`flex items-center justify-between py-2.5 px-2 cursor-default transition-colors duration-200 rounded-lg ${theme === 'dark' ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'} ${index < indices.length - 1 ? `border-b ${theme === 'dark' ? 'border-slate-800/40' : 'border-slate-100'}` : ''}`}
              >
                {/* Left: Price + Change */}
                <div className="flex flex-col">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-base font-bold tracking-tight tabular-nums">
                      {ticker.price}
                    </span>
                    <span className={`text-[10px] font-semibold uppercase ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                      USD
                    </span>
                  </div>
                  <div className={`text-xs font-bold flex items-center gap-1 ${ticker.isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {ticker.isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {ticker.changePercent}
                  </div>
                </div>

                {/* Right: Name + Icon */}
                <div className="flex items-center gap-2">
                  <div className="flex flex-col items-end">
                    <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                      {ticker.name}
                    </span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                      {ticker.id}
                    </span>
                  </div>
                  <div 
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white font-black text-[10px] shadow-md"
                    style={{ backgroundColor: icon.color }}
                  >
                    {icon.label}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className={`mt-2 pt-2 border-t ${theme === 'dark' ? 'border-slate-800/50' : 'border-slate-200'} flex justify-between items-center text-[9px] font-bold text-slate-500 tracking-widest uppercase`}>
        <div className="flex items-center gap-1.5">
          <span className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"></span>
          Live
        </div>
        <div>~1min delay</div>
      </div>
    </div>
  );
};

export default MarketDashboard;
