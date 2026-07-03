import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Headphones, Radio, Volume2, VolumeX, FastForward, Rewind } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PodcastPlayerProps {
  audioUrl?: string;
  loading: boolean;
  onGenerate: () => void;
}

const PodcastPlayer: React.FC<PodcastPlayerProps> = ({ audioUrl, loading, onGenerate }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [volume, isMuted, playbackRate]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !audioRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const seekTime = pos * duration;
    audioRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const skip = (amount: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + amount));
    }
  };

  const speeds = [1, 1.25, 1.5, 2];

  return (
    <div className="glass-card p-6 relative overflow-hidden group transition-all duration-500">
      {/* Decorative pulse background */}
      <motion.div 
        animate={{ 
          scale: isPlaying ? [1, 1.2, 1] : 1, 
          opacity: isPlaying ? [0.4, 0.6, 0.4] : 0.3 
        }}
        transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
        className="absolute -bottom-10 -right-10 w-48 h-48 bg-teal-500/20 rounded-full blur-3xl pointer-events-none"
      ></motion.div>
      
      <div className="flex justify-between items-center mb-6 z-10 relative">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-3">
          <div className="bg-teal-500/20 p-2 rounded-lg">
            <Headphones className="text-teal-400" size={20} />
          </div>
          <span className="flex flex-col">
            <span className=" premium-gradient-text">FinPulse Daily</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-medium">AI Insights Podcast</span>
          </span>
        </h2>
        
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onGenerate}
          disabled={loading}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border shadow-lg ${
            loading 
              ? 'bg-slate-800 border-slate-700 text-slate-500' 
              : !!audioUrl 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                : 'bg-teal-500 border-teal-400 text-slate-900 shadow-teal-500/20'
          }`}
        >
          {loading ? (
            <>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="h-3 w-3 border-b-2 border-slate-500 rounded-full"
              ></motion.div>
              <span>Synthesizing...</span>
            </>
          ) : (
            <>
              <Radio size={16} />
              <span>{audioUrl ? 'Regenerate' : 'Generate Podcast'}</span>
            </>
          )}
        </motion.button>
      </div>

      <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-5 border border-slate-800/50 shadow-inner z-10 relative">
        <div className="flex items-center gap-5">
          {/* Main Play/Pause */}
          <div className="relative flex-shrink-0">
             {isPlaying && (
               <motion.div 
                 layoutId="glow"
                 className="absolute inset-0 bg-teal-500/40 blur-xl rounded-full"
                 animate={{ scale: [1, 1.4, 1] }}
                 transition={{ repeat: Infinity, duration: 2 }}
               />
             )}
             <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={togglePlay}
              disabled={!audioUrl}
              className={`w-14 h-14 rounded-full flex items-center justify-center relative z-10 transition-all ${
                audioUrl 
                  ? 'bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-900 shadow-lg shadow-teal-500/20' 
                  : 'bg-slate-800 text-slate-600'
              }`}
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </motion.button>
          </div>
          
          <div className="flex-grow min-w-0">
            <div className="flex justify-between items-end mb-2">
              <div className="flex flex-col">
                <span className="text-slate-100 font-bold text-sm truncate">Market Pulse Dialogue</span>
                <span className="text-xs text-slate-500 font-medium">Hosts: Ido & Dana</span>
              </div>
              <div className="flex items-center gap-3 text-slate-400">
                 {/* Speed Control */}
                 <div className="relative">
                   <button 
                     onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                     className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded border border-slate-700 transition-colors"
                   >
                     {playbackRate}x
                   </button>
                   <AnimatePresence>
                     {showSpeedMenu && (
                       <motion.div 
                         initial={{ opacity: 0, y: 10 }}
                         animate={{ opacity: 1, y: 0 }}
                         exit={{ opacity: 0, y: 10 }}
                         className="absolute bottom-full left-0 mb-2 bg-slate-800 border border-slate-700 rounded-lg shadow-xl p-1 z-50 min-w-[60px]"
                       >
                         {speeds.map(s => (
                           <button 
                             key={s} 
                             onClick={() => { setPlaybackRate(s); setShowSpeedMenu(false); }}
                             className={`block w-full text-left px-3 py-1.5 text-[10px] rounded hover:bg-teal-500/10 transition-colors ${playbackRate === s ? 'text-teal-400' : 'text-slate-400'}`}
                           >
                             {s}x
                           </button>
                         ))}
                       </motion.div>
                     )}
                   </AnimatePresence>
                 </div>
                 <span className="text-[10px] font-mono w-20 text-right">
                   {formatTime(currentTime)} <span className="opacity-30">/</span> {formatTime(duration || 0)}
                 </span>
              </div>
            </div>
            
            {/* Custom Progress Bar */}
            <div 
              ref={progressBarRef}
              onClick={handleSeek}
              className="h-2 bg-slate-800 rounded-full cursor-pointer relative group overflow-hidden"
            >
                <div 
                  className="absolute left-0 top-0 h-full bg-slate-700 transition-all duration-300 opacity-0 group-hover:opacity-100"
                  style={{ width: '100%' }}
                />
                <motion.div 
                  className="absolute left-0 top-0 h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full z-10"
                  style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                />
                
                {/* Visualizer bars embedded in progress */}
                <div className="absolute inset-0 flex items-center justify-around px-2 opacity-20 pointer-events-none">
                   {[...Array(40)].map((_, i) => (
                     <motion.div 
                        key={i}
                        animate={{ 
                          height: isPlaying ? [`${20 + Math.random() * 60}%`, `${10 + Math.random() * 40}%`, `${20 + Math.random() * 60}%`] : '20%' 
                        }}
                        transition={{ repeat: Infinity, duration: 0.5 + Math.random() * 0.5 }}
                        className="w-[1px] bg-white rounded-full"
                     />
                   ))}
                </div>
            </div>
            
            <div className="flex justify-between items-center mt-3">
              <div className="flex items-center gap-4 text-slate-500">
                <button onClick={() => skip(-10)} className="hover:text-teal-400 transition-colors"><Rewind size={16} /></button>
                <button onClick={() => skip(10)} className="hover:text-teal-400 transition-colors"><FastForward size={16} /></button>
              </div>
              
              <div className="flex items-center gap-3 group/vol">
                <button 
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-slate-500 hover:text-teal-400 transition-colors"
                >
                  {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-16 h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-teal-500 group-hover/vol:bg-slate-700 transition-colors"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <audio 
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="hidden"
      />
      
      {!audioUrl && !loading && (
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-slate-500 text-[10px] mt-4 text-center z-10 relative font-medium leading-relaxed"
        >
          No daily briefing ready. Press generate to create today's <br/> automated financial dialogue with our AI analyst team.
        </motion.p>
      )}
    </div>
  );
};

export default PodcastPlayer;
