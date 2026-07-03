import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface SummaryCardsProps {
  summary: string;
  loading: boolean;
  onGenerate: () => void;
}

const SummaryCards: React.FC<SummaryCardsProps> = ({ summary, loading, onGenerate }) => {
  return (
    <div className="glass-card p-6 h-[400px] flex flex-col relative overflow-hidden group">
      <motion.div 
        animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
        transition={{ repeat: Infinity, duration: 10, ease: 'easeInOut' }}
        className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl -mr-10 -mt-10"
      ></motion.div>
      
      <div className="flex justify-between items-center mb-6 z-10">
        <h2 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
          <Sparkles className="text-teal-400" size={20} />
          AI Executive Summary
        </h2>
        
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onGenerate}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-teal-300 px-4 py-2 rounded-lg font-medium text-sm transition-colors border border-slate-700 hover:border-teal-500/50 hover:shadow-[0_0_15px_rgba(20,184,166,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="rounded-full h-4 w-4 border-b-2 border-teal-300"
              ></motion.div>
              Generating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Generate Summary <ArrowRight size={16} />
            </span>
          )}
        </motion.button>
      </div>

      <div className="flex-grow bg-slate-800/30 rounded-xl border border-slate-700/50 p-5 overflow-y-auto custom-scrollbar z-10 shadow-inner">
        {summary ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="prose prose-invert max-w-none"
          >
            <p className="text-slate-300 leading-relaxed text-[15px] whitespace-pre-wrap">
              {summary}
            </p>
          </motion.div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-3">
            <motion.div
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Sparkles size={32} />
            </motion.div>
            <p className="text-sm font-medium">Click generate to create an AI summary from latest news.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SummaryCards;
