import { create } from 'zustand';

export type NewsCategory = 'All' | 'Markets' | 'Sectors' | 'Stocks' | 'Crypto';

interface NewsItem {
  id: string;
  source: string;
  title: string;
  link: string;
  category?: string;
  timestamp?: string;
}

interface AppState {
  theme: 'dark' | 'light';
  activeTab: NewsCategory;
  searchQuery: string;
  isAudioPlaying: boolean;
  isDeepScanning: boolean;
  tickerNews: NewsItem[];
  setAudioPlaying: (playing: boolean) => void;
  setActiveTab: (tab: NewsCategory) => void;
  setSearchQuery: (query: string) => void;
  setDeepScanning: (scanning: boolean) => void;
  setTickerNews: (news: NewsItem[]) => void;
  clearSearch: () => void;
  toggleTheme: () => void;
}

export const useStore = create<AppState>((set) => ({
  theme: 'dark',
  activeTab: 'All',
  searchQuery: '',
  isAudioPlaying: false,
  isDeepScanning: false,
  tickerNews: [],
  setAudioPlaying: (playing) => set({ isAudioPlaying: playing }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setDeepScanning: (scanning) => set({ isDeepScanning: scanning }),
  setTickerNews: (news) => set({ tickerNews: news }),
  clearSearch: () => set({ searchQuery: '', activeTab: 'All', tickerNews: [] }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
}));
