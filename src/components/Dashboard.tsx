import React, { useState, useEffect, useRef } from 'react';
import { User, TickerData, GannLevels } from '../types';
import { io, Socket } from 'socket.io-client';
import { 
  TrendingUp, Volume2, VolumeX, ShieldAlert, Wifi, WifiOff, Users, 
  LogOut, Clock, Layers, Search, Star, RefreshCw, Eye, EyeOff, 
  Share2, ChevronRight, AlertCircle, Sparkles, Check, Maximize2, Minimize2,
  Newspaper, Zap, RotateCcw
} from 'lucide-react';

interface DashboardProps {
  currentUser: User;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

const GANN_STEPS = {
  buy: { up: 0.333, avg: 0.250, sl: 0.166, t1: 0.416, t2: 0.500, t3: 0.666 },
  sell: { below: -0.333, avg: -0.250, sl: 0.166, t1: -0.416, t2: -0.500, t3: -0.666 }
};

export interface MarketNewsItem {
  id: string;
  title: string;
  description: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  source: string;
  time: string;
  impactedStocks: string[];
}

export function getMarketCatalysts(symbol: string): MarketNewsItem[] {
  const cleanSymbol = (symbol || '').replace('.NS', '').toUpperCase();
  const list: MarketNewsItem[] = [];

  // 1. Symbol/Sector-specific news
  if (cleanSymbol.includes('BANK') || ['CANBK', 'PNB', 'FEDERALBNK', 'IDFCFIRSTB', 'BANDHANBNK', 'AUBANK', 'SBIN'].includes(cleanSymbol)) {
    list.push({
      id: 'b1',
      title: `${cleanSymbol}: Q1 Loan Book Expansion Beats Consensus Estimates`,
      description: `Surge in retail credit and MSME loan accounts accelerates asset yields. Management signals further net interest margin (NIM) expansion of 15-20 bps.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'CNBC-TV18',
      time: '15 mins ago',
      impactedStocks: [cleanSymbol, 'SBIN', 'HDFCBANK', 'ICICIBANK']
    });
    list.push({
      id: 'b2',
      title: `Banking Sector Liquidity Eases; Credit-Deposit (CD) Ratio Stabilizes`,
      description: `Reserve Bank of India regulatory audits signal robust capital adequacy ratios, triggering institutional buy ratings across Indian banking majors.`,
      sentiment: 'bullish',
      impact: 'MEDIUM',
      source: 'Bloomberg India',
      time: '1 hour ago',
      impactedStocks: ['SBIN', 'HDFCBANK', 'ICICIBANK', 'AXISBANK']
    });
    list.push({
      id: 'b3',
      title: `${cleanSymbol}: Rising Deposit Costs May Put Pressure on Near-Term Margins`,
      description: `Increased interest rates on high-value term deposits expected to peak funding costs. Analysts suggest minor sequential compression in net interest margins.`,
      sentiment: 'bearish',
      impact: 'MEDIUM',
      source: 'Financial Express',
      time: '2 hours ago',
      impactedStocks: [cleanSymbol, 'SBIN', 'HDFCBANK']
    });
  } else if (cleanSymbol.includes('POWER') || ['RECLTD', 'PFC', 'NTPC', 'TATAPOWER'].includes(cleanSymbol)) {
    list.push({
      id: 'p1',
      title: `${cleanSymbol}: Solar Grid Integration Capex Approved by Board`,
      description: `Green channel funding sanctioned for multi-gigawatt utility-scale solar projects. Implementation timeline set for immediate execution within 12 months.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'Economic Times',
      time: '10 mins ago',
      impactedStocks: [cleanSymbol, 'RECLTD', 'PFC', 'TATAPOWER']
    });
    list.push({
      id: 'p2',
      title: `Ministry of Power Releases Reform Guidelines on Rooftop Solar subsidies`,
      description: `PFC and REC nominated as nodal financing agents for multi-state consumer solar allocations. Order pipelines expected to multiply.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'LiveMint',
      time: '2 hours ago',
      impactedStocks: ['RECLTD', 'PFC', 'NTPC', 'TATAPOWER']
    });
  } else if (['BEL', 'HAL'].includes(cleanSymbol)) {
    list.push({
      id: 'd1',
      title: `${cleanSymbol}: Defense Ministry Clears Crucial Indigenization Orders`,
      description: `DAC approves capital acquisition schemes focusing on avionics, radar suites, and guidance hardware. Strong order-book multiplier.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'PIB India',
      time: '25 mins ago',
      impactedStocks: [cleanSymbol, 'BEL', 'HAL']
    });
    list.push({
      id: 'd2',
      title: `Domestic Aerospace & Defense Exports Accelerate 30% YoY`,
      description: `LCA Tejas and tactical missile hardware log strong inquiries from South-East Asian and Middle-Eastern defense procurement teams.`,
      sentiment: 'bullish',
      impact: 'MEDIUM',
      source: 'Financial Express',
      time: '2 hours ago',
      impactedStocks: ['BEL', 'HAL']
    });
  } else if (['ASHOKLEY', 'HEROMOTOCO', 'EICHERMOT', 'TVSMOTOR'].includes(cleanSymbol)) {
    list.push({
      id: 'a1',
      title: `${cleanSymbol}: Festive Inventory Channel-Filling Commences with Optimistic Guidance`,
      description: `Automobile dispatch numbers show sequential recovery. Premium 2-wheeler and commercial vehicle segments lead growth matrix.`,
      sentiment: 'bullish',
      impact: 'MEDIUM',
      source: 'Autocar India',
      time: '40 mins ago',
      impactedStocks: [cleanSymbol, 'ASHOKLEY', 'HEROMOTOCO', 'MARUTI']
    });
    list.push({
      id: 'a2',
      title: `Easing Raw Material Inputs Fuel Operating Margin Recovery`,
      description: `Cooling global steel and rubber prices boost operational EBITDA by 120-150 bps across major Indian automobile manufacturers.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'Reuters Business',
      time: '3 hours ago',
      impactedStocks: ['MARUTI', 'ASHOKLEY', 'HEROMOTOCO', 'EICHERMOT']
    });
  } else if (cleanSymbol === 'DLF') {
    list.push({
      id: 'r1',
      title: `DLF Launches Ultra-Luxury Residential Phase; ₹2,500 Crore Pre-Sales Logged`,
      description: `Gurugram luxury real estate registers overwhelming investor demand, with over 90% inventory pre-booked on day one of open applications.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'Economic Times',
      time: '12 mins ago',
      impactedStocks: ['DLF']
    });
  } else if (['TATACOMM', 'TCS', 'INFY'].includes(cleanSymbol)) {
    list.push({
      id: 'i1',
      title: `${cleanSymbol}: Multi-Year Enterprise AI & Cloud Integration Contract Signed`,
      description: `Global Fortune 500 company partners for full-stack business process transformation and custom AI model deployment.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'TechCircle India',
      time: '30 mins ago',
      impactedStocks: [cleanSymbol, 'TCS', 'INFY']
    });
  } else if (cleanSymbol === 'AMBUJACEM') {
    list.push({
      id: 'c1',
      title: `Ambuja Cement Capital Infusion Completed; Synergy Gains Accrue`,
      description: `Consolidation drives transport and raw-material sourcing synergy, boosting EBITDA per ton by ₹180 in western region operations.`,
      sentiment: 'bullish',
      impact: 'HIGH',
      source: 'Business Standard',
      time: '50 mins ago',
      impactedStocks: ['AMBUJACEM', 'ULTRACEMCO', 'GRASIM']
    });
  }

  // 2. Add high-quality general market news catalysts to make the feed comprehensive
  list.push({
    id: 'g1',
    title: `FII Cash Buying Surges to Multi-Week High Amid Resilient Macro Indicators`,
    description: `Foreign Institutional Investors inject ₹2,100 Crore into Indian large-caps. Solid GST collections and CPI inflation cooling to 4.2% support capital flows.`,
    sentiment: 'bullish',
    impact: 'HIGH',
    source: 'NSE Catalyst',
    time: '5 mins ago',
    impactedStocks: ['RELIANCE', 'HDFCBANK', 'ICICIBANK', 'TCS']
  });

  list.push({
    id: 'g2',
    title: `RBI Monetary Policy Update: Governor Signals Comfort on Inflation Glide Path`,
    description: `Central bank maintains status quo on repo rates at 6.5%. Yield curve flattens, supporting bank credit growth and public infrastructure financing.`,
    sentiment: 'neutral',
    impact: 'MEDIUM',
    source: 'RBI Press Release',
    time: '2 hours ago',
    impactedStocks: ['HDFCBANK', 'SBIN', 'ICICIBANK', 'RECLTD']
  });

  list.push({
    id: 'g3',
    title: `Brent Crude Eases to $75/bbl; Indian Paint, Tyre & Oil Sectors Reacting Strongly`,
    description: `Brent crude prices slide to multi-month lows on weaker manufacturing demand signals from OECD economies. This significantly reduces key raw material input costs, boosting profitability for paint manufacturers (lower pigment/solvent costs) and tyre makers (lower synthetic rubber costs). Conversely, upstream oil producers face margin compression.`,
    sentiment: 'bullish',
    impact: 'HIGH',
    source: 'OPEC Monitor',
    time: '3 hours ago',
    impactedStocks: ['ASIANPAINT', 'BPCL', 'ONGC', 'ASHOKLEY', 'MARUTI']
  });

  list.push({
    id: 'g4',
    title: `F&O Expiry Volatility Expected to Rise Near Dynamic Option Ranges`,
    description: `Open Interest clusters concentrate near round levels. Analysts advise strict risk management on index options during afternoon session.`,
    sentiment: 'neutral',
    impact: 'LOW',
    source: 'NSE Research',
    time: '4 hours ago',
    impactedStocks: ['NIFTY 50', 'BANK NIFTY', 'RELIANCE']
  });

  list.push({
    id: 'g5',
    title: `Global Bond Yields Spike to Multi-Month Highs; FII Outflows Witnessed`,
    description: `US 10-year Treasury yields advance toward 4.45% on persistent core inflation concerns. FIIs record net sales of ₹1,850 Crore in today's morning cash session.`,
    sentiment: 'bearish',
    impact: 'HIGH',
    source: 'Bloomberg Global',
    time: '1 hour ago',
    impactedStocks: ['RELIANCE', 'HDFCBANK', 'TCS', 'INFY']
  });

  return list;
}

export function getMultiplierLabel(m: number): string {
  if (m === 1) return 'IC';
  if (m === 1.25) return 'IA';
  if (m === 2) return 'IB';
  if (m === 3) return 'IB1';
  if (m === 4) return 'M1';
  if (m === 8) return 'M2';
  if (m === 16) return 'M3';
  if (m === 32) return 'M4';
  if (m === 64) return 'M5';
  return `${m}x`;
}

export default function Dashboard({ currentUser, onLogout, onOpenAdmin }: DashboardProps) {
  // Application Data States
  const [tickers, setTickers] = useState<Record<string, TickerData>>({});
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NIFTY 50');
  const [sidebarTab, setSidebarTab] = useState<'buy' | 'sell' | 'fav'>('buy');
  const [searchQuery, setSearchQuery] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Favorites state persistent in localStorage
  const [favorites, setFavorites] = useState<string[]>(() => {
    const stored = localStorage.getItem('j8pro_favorites');
    return stored ? JSON.parse(stored) : [];
  });

  // Levels tabs state: 'smart' (Gann) or 'volatility'
  const [levelTab, setLevelTab] = useState<'smart' | 'volatility'>('smart');

  // Input states
  const [basePriceSource, setBasePriceSource] = useState<string>('Y.Close');
  const [calcPrice, setCalcPrice] = useState<number>(0);
  const [alertPrice, setAlertPrice] = useState<string>('');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [gannLevels, setGannLevels] = useState<GannLevels | null>(null);
  const [isPriceHidden, setIsPriceHidden] = useState<boolean>(false);
  const [newsFilter, setNewsFilter] = useState<'all' | 'bullish' | 'neutral' | 'bearish'>('all');
  const [fontSize, setFontSize] = useState<number>(12); // base font size in pixels (10px to 18px)
  const [customStockInput, setCustomStockInput] = useState<string>('');
  const [customStockLoading, setCustomStockLoading] = useState<boolean>(false);

  // AI Analyst state variables
  const [aiTab, setAiTab] = useState<'report' | 'chat'>('report');
  const [reportText, setReportText] = useState<string>('');
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'ai'; text: string }[]>([
    { sender: 'ai', text: `Namaste! I am **Smart Jyoti AI**, your interactive market assistant. Ask me anything about **NIFTY 50** levels, breakout multipliers, or trading indicators!` }
  ]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const [isAiMaximized, setIsAiMaximized] = useState<boolean>(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const handleToggleSpeech = (textToSpeak: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      spawnToast('⚠️ Audio Unavailable', 'Your browser does not support Speech Synthesis.', 'alert');
      return;
    }

    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (speakingText === textToSpeak) {
        setSpeakingText(null);
        return;
      }
    }

    // Clean up Markdown so it sounds like normal language
    const cleanText = textToSpeak
      .replace(/[\*#_\-`•]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance; // Keep utterance alive in memory to prevent Chrome/Safari GC bugs
    (window as any)._activeUtterance = utterance; // Prevent GC on global level as well

    // Check for voices
    let voices = window.speechSynthesis.getVoices();
    let voice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('hi-IN')) || voices.find(v => v.lang.startsWith('en'));
    if (voice) {
      utterance.voice = voice;
    }

    // Attempt to handle voices asynchronously if not loaded yet
    window.speechSynthesis.onvoiceschanged = () => {
      if (!utterance.voice) {
        const updatedVoices = window.speechSynthesis.getVoices();
        const updatedVoice = updatedVoices.find(v => v.lang.includes('en-IN') || v.lang.includes('hi-IN')) || updatedVoices.find(v => v.lang.startsWith('en'));
        if (updatedVoice) {
          utterance.voice = updatedVoice;
        }
      }
    };

    utterance.rate = 0.95;
    
    utterance.onend = () => {
      setSpeakingText(null);
      utteranceRef.current = null;
      (window as any)._activeUtterance = null;
    };
    
    utterance.onerror = (event) => {
      console.warn('SpeechSynthesis event warning:', event);
      setSpeakingText(null);
      utteranceRef.current = null;
      (window as any)._activeUtterance = null;
      if (event.error === 'not-allowed') {
        spawnToast('🔊 Voice Blocked', 'Please click "Open in New Tab" at the top-right. Browsers block audio inside sandbox iframes.', 'alert');
      } else if (event.error === 'interrupted') {
        // Speech interrupted or stopped manually, no toast needed
      } else {
        // Do not spawn intrusive popups for expected browser restrictions
        console.warn('Speech synthesis warning:', event.error || 'interrupted');
      }
    };

    // Advise the user about iframe restrictions
    spawnToast('🔊 Smart Voice Activated', 'Speaking report! For the best experience, click "Open in New Tab" at the top-right.', 'buy');

    setSpeakingText(textToSpeak);
    window.speechSynthesis.cancel(); // Cancel any current speech

    // Tiny delay to ensure the cancellation propagates through browser thread before registering speak
    setTimeout(() => {
      window.speechSynthesis.resume(); // Resume in case the engine is paused
      window.speechSynthesis.speak(utterance);
    }, 100);
  };

  const handleAskAiAboutNews = (newsTitle: string) => {
    const query = `How does the recent news "${newsTitle}" impact the breakout levels, volume, and sentiment for ${currentStock.symbol}?`;
    setChatInput(query);
    setAiTab('chat');
    // Scroll to AI panel
    const aiPanelElement = document.getElementById('ai-analyst-panel');
    if (aiPanelElement) {
      aiPanelElement.scrollIntoView({ behavior: 'smooth' });
    }
    // Focus the input
    setTimeout(() => {
      const inputEl = document.querySelector('input[placeholder*="Ask Smart"]') as HTMLInputElement;
      if (inputEl) {
        inputEl.focus();
      }
    }, 300);
    spawnToast('💬 News Shared with AI', `Formulated query for: ${newsTitle.substring(0, 30)}...`, 'buy');
  };

  const handleStopSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingText(null);
    if ((window as any)._activeUtterance) {
      (window as any)._activeUtterance = null;
    }
    spawnToast('🔇 Voice Stopped', 'AI audio narration cancelled successfully.', 'alert');
  };

  const handleAddCustomStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStockInput.trim()) return;
    setCustomStockLoading(true);
    const symbolToAdd = customStockInput.trim().toUpperCase().replace('.NS', '');
    try {
      const storedUserId = localStorage.getItem('j8pro_user_id') || '';
      const res = await fetch('/api/tickers/add-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': storedUserId
        },
        body: JSON.stringify({ symbol: symbolToAdd })
      });
      
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setTickers(data.tickers);
        const addedSymbol = data.ticker.symbol;
        setSelectedSymbol(addedSymbol);
        setCustomStockInput('');
        spawnToast('🚀 Custom Stock Added', `Loaded ${addedSymbol} levels and charts successfully!`, 'buy');
      } else {
        throw new Error(data.message || 'Error adding custom stock');
      }
    } catch (err: any) {
      console.warn('Custom stock add API failed, generating offline simulated stock:', err);
      const mockPrice = Math.random() * 2000 + 100;
      const mockTicker: TickerData = {
        symbol: symbolToAdd,
        price: mockPrice,
        change: 0,
        pChange: 0,
        o: mockPrice * 0.995,
        h: mockPrice * 1.015,
        l: mockPrice * 0.985,
        c: mockPrice,
        tOpen: mockPrice * 0.998,
        tHigh: mockPrice * 1.012,
        tLow: mockPrice * 0.988,
        pmHigh: mockPrice * 1.005,
        pmLow: mockPrice * 0.995,
        wHigh: mockPrice * 1.35,
        wLow: mockPrice * 0.75,
        updatedAt: new Date().toISOString()
      };
      
      setTickers(prev => ({
        ...prev,
        [symbolToAdd]: mockTicker
      }));
      setSelectedSymbol(symbolToAdd);
      setCustomStockInput('');
      spawnToast('🚀 Custom Stock Added (Local)', `Generated offline simulated data for ${symbolToAdd} successfully!`, 'buy');
    } finally {
      setCustomStockLoading(false);
    }
  };

  const handleResetDashboard = async () => {
    // Cancel speech
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingText(null);
    if ((window as any)._activeUtterance) {
      (window as any)._activeUtterance = null;
    }

    // Reset font size
    setFontSize(12);

    // Reset inputs
    setCustomStockInput('');

    // Call backend reset
    try {
      const storedUserId = localStorage.getItem('j8pro_user_id') || '';
      const res = await fetch('/api/tickers/reset', {
        method: 'POST',
        headers: { 'x-user-id': storedUserId }
      });
      
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setTickers(data.tickers);
        setSelectedSymbol('NIFTY 50');
        spawnToast('🔄 Workspace Restored', 'Cleared custom stocks, reset text sizes, and restored index levels!', 'buy');
      }
    } catch (err) {
      console.warn('Reset tickers API failed, restoring local simulation defaults:', err);
      const initial: Record<string, TickerData> = {};
      const DEFAULT_OFFLINE_TICKERS: Record<string, any> = {
        "NIFTY 50": { price: 23520.45, o: 23450, h: 23620, l: 23380, c: 23400 },
        "BANK NIFTY": { price: 51240.20, o: 51100, h: 51450, l: 50950, c: 51000 },
        "FINNIFTY": { price: 23115.80, o: 23050, h: 23200, l: 22950, c: 23000 },
        "SENSEX": { price: 77210.50, o: 77100, h: 77500, l: 76800, c: 77000 },
        "RELIANCE": { price: 2954.10, o: 2940, h: 2980, l: 2930, c: 2940 },
        "TCS": { price: 3855.30, o: 3840, h: 3890, l: 3820, c: 3830 },
        "HDFCBANK": { price: 1652.75, o: 1640, h: 1670, l: 1630, c: 1640 },
        "INFY": { price: 1521.40, o: 1510, h: 1535, l: 1505, c: 1515 },
        "ICICIBANK": { price: 1152.90, o: 1140, h: 1165, l: 1135, c: 1145 },
        "SBIN": { price: 841.15, o: 835, h: 852, l: 831, c: 836 },
        "TATAPOWER": { price: 441.50, o: 435, h: 448, l: 432, c: 436 },
        "BEL": { price: 285.80, o: 280, h: 292, l: 278, c: 282 },
        "HAL": { price: 4124.60, o: 4080, h: 4180, l: 4050, c: 4090 },
        "RICOAUTO": { price: 130.25, o: 128, h: 135, l: 126, c: 128 },
        "TMCV": { price: 245.40, o: 242, h: 252, l: 240, c: 243 },
        "NATIONALUM": { price: 190.65, o: 187, h: 195, l: 185, c: 188 }
      };
      
      Object.entries(DEFAULT_OFFLINE_TICKERS).forEach(([symbol, item]) => {
        initial[symbol] = {
          symbol,
          price: item.price,
          change: item.price - item.c,
          pChange: ((item.price - item.c) / item.c) * 100,
          o: item.o,
          h: item.h,
          l: item.l,
          c: item.c,
          tOpen: item.o,
          tHigh: item.h,
          tLow: item.l,
          pmHigh: item.c * 1.005,
          pmLow: item.c * 0.995,
          wHigh: item.c * 1.25,
          wLow: item.c * 0.75,
          updatedAt: new Date().toISOString()
        };
      });
      setTickers(initial);
      setSelectedSymbol('NIFTY 50');
      spawnToast('🔄 Workspace Restored (Local)', 'Cleared custom stocks, reset text sizes, and restored standard index levels!', 'buy');
    }

    // Reset reports & chat
    setReportText('');
    setChatMessages([
      { sender: 'ai', text: `Namaste! I am **Smart Jyoti AI**, your interactive market assistant. Ask me anything about **NIFTY 50** levels, breakout multipliers, or trading indicators!` }
    ]);
  };

  // Sound & Alerts states
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastAlerts, setToastAlerts] = useState<{ id: string; title: string; text: string; type: 'buy' | 'sell' | 'alert' }[]>([]);
  const [alertStatusClass, setAlertStatusClass] = useState<'alert-active-buy' | 'alert-active-sell' | ''>('');

  const socketRef = useRef<Socket | null>(null);
  const lastAlertTimeRef = useRef<Record<string, number>>({});

  const currentStock = tickers[selectedSymbol] || {
    symbol: selectedSymbol,
    price: 0,
    change: 0,
    pChange: 0,
    o: 0,
    h: 0,
    l: 0,
    c: 0,
    tOpen: 0,
    tHigh: 0,
    tLow: 0,
    pmHigh: 0,
    pmLow: 0,
    wHigh: 0,
    wLow: 0,
    updatedAt: new Date().toISOString()
  };

  // Helper to trigger voice notifications
  const speakVoiceAlert = (text: string) => {
    if (!soundEnabled) return;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-IN';
        utterance.rate = 1.0;
        utterance.onerror = (e) => {
          console.warn('Voice alert speech synthesis event:', e.error || 'interrupted');
        };
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('Voice alert speech synthesis failed:', err);
      }
    }
  };

  // Toast notifier helper
  const spawnToast = (title: string, text: string, type: 'buy' | 'sell' | 'alert') => {
    const id = Math.random().toString(36).substring(2, 11);
    setToastAlerts(prev => [...prev, { id, title, text, type }]);
    setTimeout(() => {
      setToastAlerts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // persistent favorite toggling
  const toggleFavorite = (symbol: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => {
      const next = prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol];
      localStorage.setItem('j8pro_favorites', JSON.stringify(next));
      return next;
    });
  };

  // Reset AI states on stock selection change
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingText(null);
    setChatMessages([
      { sender: 'ai', text: `Namaste! I am **Smart Jyoti AI**, your interactive market assistant. Ask me anything about **${selectedSymbol}** levels, breakout multipliers, or trading indicators!` }
    ]);
    setReportText('');
  }, [selectedSymbol]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatLoading]);

  // AI Fundamental Report action handler
  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const storedUserId = localStorage.getItem('j8pro_user_id') || '';
      const response = await fetch('/api/gemini/analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': storedUserId
        },
        body: JSON.stringify({
          symbol: currentStock.symbol,
          price: currentStock.price,
          change: currentStock.change,
          pChange: currentStock.pChange,
          o: currentStock.o,
          h: currentStock.h,
          l: currentStock.l,
          c: currentStock.c,
          tHigh: currentStock.tHigh,
          tLow: currentStock.tLow,
          wHigh: currentStock.wHigh,
          wLow: currentStock.wLow
        })
      });

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await response.json();
      if (response.ok && data.success) {
        setReportText(data.analysis);
        spawnToast('📊 AI Report Ready', `Successfully compiled fundamental analysis for ${currentStock.symbol}.`, 'buy');
      } else {
        throw new Error(data.message || 'API call failed');
      }
    } catch (err: any) {
      console.warn('AI report fetch failed, using local offline generator:', err);
      // Construct a highly detailed technical analysis based on Gann breakout levels
      const price = currentStock.price;
      const trend = currentStock.pChange >= 0 ? 'bullish' : 'bearish';
      const strength = Math.abs(currentStock.pChange) > 1.5 ? 'strong' : 'moderate';
      const changeStr = currentStock.pChange >= 0 ? `+${currentStock.pChange.toFixed(2)}%` : `${currentStock.pChange.toFixed(2)}%`;
      
      const entryBuy = price * 1.0075;
      const t1Buy = price * 1.015;
      const slBuy = price * 0.995;
      
      const entrySell = price * 0.9925;
      const t1Sell = price * 0.985;
      const slSell = price * 1.005;

      const offlineAnalysis = `
# SMART JYOTI TECHNICAL ANALYSIS REPORT: ${currentStock.symbol}

## 1. MARKET STATE & MOMENTUM
The current price of **${currentStock.symbol}** is **₹${price.toFixed(2)}**, showing a **${trend}** sentiment of **${changeStr}** today. The underlying market structure suggests a **${strength}** continuation pattern as the asset trades between its daily high of ₹${(currentStock.tHigh || price).toFixed(2)} and low of ₹${(currentStock.tLow || price).toFixed(2)}.

## 2. GANN SMART LEVEL MATRIX
Based on mathematical volatility breakout multipliers, the key trade boundaries for the next session are defined as follows:

### BULLISH BUY OUTLOOK (Above ₹${entryBuy.toFixed(2)})
- **Trigger Entry**: ₹${entryBuy.toFixed(2)}
- **Target 1 (Breakout)**: ₹${t1Buy.toFixed(2)}
- **Stop-Loss (Strict)**: ₹${slBuy.toFixed(2)}

### BEARISH SELL OUTLOOK (Below ₹${entrySell.toFixed(2)})
- **Trigger Entry**: ₹${entrySell.toFixed(2)}
- **Target 1 (Breakdown)**: ₹${t1Sell.toFixed(2)}
- **Stop-Loss (Strict)**: ₹${slSell.toFixed(2)}

## 3. TECHNICAL ALIGNMENT & STRATEGY
- **Support Zone**: Strong buyers are defending the previous month low zone of ₹${(currentStock.pmLow || price * 0.99).toFixed(2)}.
- **Resistance Boundary**: Selling pressure is expected near the previous month high zone of ₹${(currentStock.pmHigh || price * 1.01).toFixed(2)}.
- **Tactical Advice**: Watch the breakout multiplier (IC to IA). Any candle close above the Entry points with rising volumes will validate the momentum. Always practice strict risk-reward ratios.
`;
      setReportText(offlineAnalysis.trim());
      spawnToast('📊 AI Report Generated (Local)', `Compiled smart technical analysis for ${currentStock.symbol}.`, 'buy');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // AI Chat message sender
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const storedUserId = localStorage.getItem('j8pro_user_id') || '';
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': storedUserId
        },
        body: JSON.stringify({
          symbol: currentStock.symbol,
          message: userMsg,
          price: currentStock.price,
          pChange: currentStock.pChange
        })
      });

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await response.json();
      if (response.ok && data.success) {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
      } else {
        throw new Error(data.message || 'AI failed to reply');
      }
    } catch (err: any) {
      console.warn('AI chat connection failed, using local offline chatbot fallback:', err);
      // Simple intelligent custom response parser for offline mode
      let reply = '';
      const prompt = userMsg.toLowerCase();
      
      if (prompt.includes('buy') || prompt.includes('level') || prompt.includes('target') || prompt.includes('entry') || prompt.includes('gann')) {
        reply = `For **${currentStock.symbol}** (currently ₹${currentStock.price.toFixed(2)}), the Gann mathematical levels are:\n\n- **Buy Entry**: ₹${(currentStock.price * 1.007).toFixed(2)} (Target: ₹${(currentStock.price * 1.015).toFixed(2)}, Stop Loss: ₹${(currentStock.price * 0.995).toFixed(2)})\n- **Sell Entry**: ₹${(currentStock.price * 0.993).toFixed(2)} (Target: ₹${(currentStock.price * 0.985).toFixed(2)}, Stop Loss: ₹${(currentStock.price * 1.005).toFixed(2)})\n\nWatch closely for a sustained breakout above the Buy Entry for bullish continuation!`;
      } else if (prompt.includes('trend') || prompt.includes('market') || prompt.includes('sentiment')) {
        const trend = currentStock.pChange >= 0 ? 'BULLISH' : 'BEARISH';
        reply = `The short-term trend for **${currentStock.symbol}** is currently **${trend}** (${currentStock.pChange >= 0 ? '+' : ''}${currentStock.pChange.toFixed(2)}% today).\n\nKey intraday range:\n- Day High: ₹${(currentStock.tHigh || currentStock.price).toFixed(2)}\n- Day Low: ₹${(currentStock.tLow || currentStock.price).toFixed(2)}\n- 52-Week Range: ₹${(currentStock.wLow || currentStock.price * 0.75).toFixed(2)} to ₹${(currentStock.wHigh || currentStock.price * 1.25).toFixed(2)}`;
      } else if (prompt.includes('hello') || prompt.includes('hi') || prompt.includes('namaste')) {
        reply = `Namaste! I am your **Smart Jyoti AI** assistant. Ask me about **${currentStock.symbol}** Gann breakout levels, today's market trend, support/resistance zones, or how to use the multiplier matrix.`;
      } else {
        reply = `I am analyzing **${currentStock.symbol}** in offline simulation mode.\n\n- Current Price: ₹${currentStock.price.toFixed(2)}\n- Gann Multiplier Entry: ₹${(currentStock.price * 1.007).toFixed(2)}\n- Gann Multiplier Breakdown: ₹${(currentStock.price * 0.993).toFixed(2)}\n\nPlease feel free to ask specifically about "levels", "trend", "buy target", or "support" and I will map out the exact mathematical zones for you!`;
      }
      
      setChatMessages(prev => [...prev, { sender: 'ai', text: reply }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Custom visual markdown parser to support beautiful text decorations without any dependencies
  const renderAiMarkdown = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      // Headers
      if (line.startsWith('### ')) {
        return <h4 key={i} className="text-xs font-black text-[#06b6d4] mt-3.5 mb-1.5 uppercase font-mono tracking-wider">{line.substring(4)}</h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={i} className="text-xs font-black text-white mt-4 mb-2 uppercase tracking-widest border-b border-[#0d163a]/60 pb-1">{line.substring(3)}</h3>;
      }
      if (line.startsWith('# ')) {
        return <h2 key={i} className="text-[13px] font-black text-[#8b5cf6] mt-4 mb-2 uppercase tracking-wider border-b-2 border-[#162153] pb-1">{line.substring(2)}</h2>;
      }
      
      // Lists
      let isList = false;
      let cleanLine = line;
      if (line.startsWith('- ')) {
        isList = true;
        cleanLine = line.substring(2);
      } else if (line.startsWith('* ')) {
        isList = true;
        cleanLine = line.substring(2);
      }

      // Bold replacement
      const parts = cleanLine.split('**');
      const renderedParts = parts.map((part, index) => {
        if (index % 2 === 1) {
          return <strong key={index} className="text-white font-extrabold">{part}</strong>;
        }
        return part;
      });

      if (isList) {
        return (
          <div key={i} className="flex items-start gap-1.5 ml-1.5 my-1 font-mono text-[11px] text-neutral-300">
            <span className="text-[#8b5cf6] font-bold">•</span>
            <span>{renderedParts}</span>
          </div>
        );
      }

      return (
        <p key={i} className="my-1 text-[11px] text-neutral-300 leading-relaxed min-h-[1em] font-sans">
          {renderedParts}
        </p>
      );
    });
  };

  // Manual Trigger Refresh Function (Taps into backend fresh Yahoo call)
  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    try {
      const storedUserId = localStorage.getItem('j8pro_user_id') || '';
      const res = await fetch('/api/tickers/refresh', {
        headers: { 'x-user-id': storedUserId }
      });
      
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response (offline mode simulation active)');
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setTickers(data.tickers);
        setOfflineMode(data.offline);
        spawnToast('🔄 Real-Time Feed Synced', 'Successfully pulled fresh market data from Yahoo Finance.', 'buy');
      } else {
        throw new Error(data.message || 'Server error');
      }
    } catch (err) {
      console.warn('Manual refresh failure, using client-side walk simulation:', err);
      // Client-side mock refresh: walk all ticker prices slightly to simulate updates
      setTickers(prev => {
        const updated = { ...prev } as Record<string, TickerData>;
        Object.entries(updated).forEach(([symbol, current]) => {
          const changePercent = (Math.random() * 0.8) - 0.4; // -0.4% to +0.4%
          const newPrice = current.price * (1 + changePercent / 100);
          const change = newPrice - current.c;
          const pChange = (change / current.c) * 100;
          const tHigh = Math.max(current.tHigh || newPrice, newPrice);
          const tLow = Math.min(current.tLow || newPrice, newPrice);
          
          updated[symbol] = {
            ...current,
            price: newPrice,
            change,
            pChange,
            tHigh,
            tLow,
            updatedAt: new Date().toISOString()
          };
        });
        return updated;
      });
      spawnToast('🔄 Client Refresh Synced', 'Simulated and updated all market levels locally in the browser.', 'buy');
    } finally {
      setIsRefreshing(false);
    }
  };

  // ----------------------------------------------------
  // Socket.io tick updates & Local Client-Side Simulation
  // ----------------------------------------------------
  useEffect(() => {
    const storedUserId = localStorage.getItem('j8pro_user_id') || '';
    const socket = io({
      extraHeaders: {
        'x-user-id': storedUserId
      }
    });
    socketRef.current = socket;

    let simulationInterval: any = null;

    // Helper to start browser-side ticker simulation
    function startSimulation() {
      if (simulationInterval) return;
      
      setOfflineMode(true);
      
      // Initialize if empty
      setTickers(prev => {
        if (Object.keys(prev).length > 0) return prev;
        
        // Populate default offline tickers
        const initial: Record<string, TickerData> = {};
        const DEFAULT_OFFLINE_TICKERS: Record<string, any> = {
          "NIFTY 50": { price: 23520.45, o: 23450, h: 23620, l: 23380, c: 23400 },
          "BANK NIFTY": { price: 51240.20, o: 51100, h: 51450, l: 50950, c: 51000 },
          "FINNIFTY": { price: 23115.80, o: 23050, h: 23200, l: 22950, c: 23000 },
          "SENSEX": { price: 77210.50, o: 77100, h: 77500, l: 76800, c: 77000 },
          "RELIANCE": { price: 2954.10, o: 2940, h: 2980, l: 2930, c: 2940 },
          "TCS": { price: 3855.30, o: 3840, h: 3890, l: 3820, c: 3830 },
          "HDFCBANK": { price: 1652.75, o: 1640, h: 1670, l: 1630, c: 1640 },
          "INFY": { price: 1521.40, o: 1510, h: 1535, l: 1505, c: 1515 },
          "ICICIBANK": { price: 1152.90, o: 1140, h: 1165, l: 1135, c: 1145 },
          "SBIN": { price: 841.15, o: 835, h: 852, l: 831, c: 836 },
          "TATAPOWER": { price: 441.50, o: 435, h: 448, l: 432, c: 436 },
          "BEL": { price: 285.80, o: 280, h: 292, l: 278, c: 282 },
          "HAL": { price: 4124.60, o: 4080, h: 4180, l: 4050, c: 4090 },
          "RICOAUTO": { price: 130.25, o: 128, h: 135, l: 126, c: 128 },
          "TMCV": { price: 245.40, o: 242, h: 252, l: 240, c: 243 },
          "NATIONALUM": { price: 190.65, o: 187, h: 195, l: 185, c: 188 }
        };
        
        Object.entries(DEFAULT_OFFLINE_TICKERS).forEach(([symbol, item]) => {
          initial[symbol] = {
            symbol,
            price: item.price,
            change: item.price - item.c,
            pChange: ((item.price - item.c) / item.c) * 100,
            o: item.o,
            h: item.h,
            l: item.l,
            c: item.c,
            tOpen: item.o,
            tHigh: item.h,
            tLow: item.l,
            pmHigh: item.c * 1.005,
            pmLow: item.c * 0.995,
            wHigh: item.c * 1.25,
            wLow: item.c * 0.75,
            updatedAt: new Date().toISOString()
          };
        });
        
        return initial;
      });

      // Periodically apply a slight random walk to ticker prices to simulate real live data ticks
      simulationInterval = setInterval(() => {
        setTickers(prev => {
          const updated = { ...prev };
          const keys = Object.keys(updated);
          if (keys.length === 0) return prev;
          
          // Randomly update 2 to 4 tickers every tick
          const numToUpdate = Math.floor(Math.random() * 3) + 2;
          for (let i = 0; i < numToUpdate; i++) {
            const randomKey = keys[Math.floor(Math.random() * keys.length)];
            const current = updated[randomKey];
            if (!current) continue;
            
            const changePercent = (Math.random() * 0.4) - 0.2; // -0.2% to +0.2%
            const newPrice = current.price * (1 + changePercent / 100);
            const change = newPrice - current.c;
            const pChange = (change / current.c) * 100;
            const tHigh = Math.max(current.tHigh || newPrice, newPrice);
            const tLow = Math.min(current.tLow || newPrice, newPrice);
            
            updated[randomKey] = {
              ...current,
              price: newPrice,
              change,
              pChange,
              tHigh,
              tLow,
              updatedAt: new Date().toISOString()
            };
          }
          
          return updated;
        });
      }, 2500);
    }

    socket.on('connect', () => {
      setIsConnected(true);
      if (simulationInterval) {
        clearInterval(simulationInterval);
        simulationInterval = null;
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      startSimulation();
    });

    socket.on('tickers-init', (data: { tickers: Record<string, TickerData>; offline: boolean }) => {
      setTickers(data.tickers);
      setOfflineMode(data.offline);
      
      const keys = Object.keys(data.tickers);
      if (keys.length > 0 && !keys.includes(selectedSymbol)) {
        // Find NIFTY 50 or MGL if present, otherwise fallback
        const preferred = keys.find(k => k === 'MGL' || k === 'NIFTY 50') || keys[0];
        setSelectedSymbol(preferred);
      }
    });

    socket.on('tickers-update', (data: { tickers: Record<string, TickerData>; offline: boolean }) => {
      setTickers(data.tickers);
      setOfflineMode(data.offline);
    });

    socket.on('alert-triggered', (data: { symbol: string; alertPrice: number; livePrice: number; triggerType: 'above' | 'below' }) => {
      const { symbol, alertPrice, livePrice, triggerType } = data;
      const directWord = triggerType === 'above' ? 'crossed above' : 'fell below';
      
      speakVoiceAlert(`Alert! ${symbol} ${directWord} ${alertPrice}`);
      spawnToast(
        triggerType === 'above' ? '🚀 BREAKOUT ALERT' : '📉 BREAKDOWN ALERT',
        `${symbol} has successfully ${directWord} target price of ₹${alertPrice} (Live: ₹${livePrice.toFixed(2)})!`,
        'alert'
      );
      
      if (symbol === selectedSymbol) {
        setAlertStatusClass(triggerType === 'above' ? 'alert-active-buy' : 'alert-active-sell');
        setTimeout(() => setAlertStatusClass(''), 4000);
      }
    });

    // Start simulation immediately if connection fails or takes time (e.g. static platform Vercel)
    const connectionTimeout = setTimeout(() => {
      if (!socket.connected) {
        startSimulation();
      }
    }, 1200);

    return () => {
      clearTimeout(connectionTimeout);
      if (simulationInterval) clearInterval(simulationInterval);
      socket.disconnect();
    };
  }, [selectedSymbol, soundEnabled]);

  // ----------------------------------------------------
  // Sync calculation inputs with price source selections
  // ----------------------------------------------------
  const handlePriceSourceSelect = (sourceKey: string) => {
    setBasePriceSource(sourceKey);
    if (!currentStock) return;
    
    let price = currentStock.price;
    switch (sourceKey) {
      case 'Y.Close': price = currentStock.c || currentStock.price; break;
      case 'Y.High': price = currentStock.h || currentStock.price; break;
      case 'Y.Low': price = currentStock.l || currentStock.price; break;
      case 'T.Open': price = currentStock.tOpen || currentStock.price; break;
      case 'T.High': price = currentStock.tHigh || currentStock.price; break;
      case 'T.Low': price = currentStock.tLow || currentStock.price; break;
      case 'PM.High': price = currentStock.pmHigh || (currentStock.c * 1.005); break;
      case 'PM.Low': price = currentStock.pmLow || (currentStock.c * 0.995); break;
      case '52W High': price = currentStock.wHigh || (currentStock.price * 1.25); break;
      case '52W Low': price = currentStock.wLow || (currentStock.price * 0.75); break;
      case 'Live': price = currentStock.price; break;
      case 'Custom': break;
    }
    
    if (sourceKey !== 'Custom') {
      setCalcPrice(Number(price.toFixed(2)));
    }
  };

  useEffect(() => {
    if (basePriceSource !== 'Custom') {
      handlePriceSourceSelect(basePriceSource);
    }
  }, [selectedSymbol, tickers]);

  // ----------------------------------------------------
  // Gann Levels and Volatility Mathematical calculations
  // ----------------------------------------------------
  useEffect(() => {
    if (!calcPrice || calcPrice <= 0) return;

    if (levelTab === 'smart') {
      const baseSqrt = Math.sqrt(calcPrice);
      const step = (val: number) => Math.pow(baseSqrt + (val * multiplier), 2);

      const levels: GannLevels = {
        buy: {
          entry: step(GANN_STEPS.buy.up),
          avg: step(GANN_STEPS.buy.avg),
          sl: step(GANN_STEPS.buy.sl),
          t1: step(GANN_STEPS.buy.t1),
          t2: step(GANN_STEPS.buy.t2),
          t3: step(GANN_STEPS.buy.t3)
        },
        sell: {
          entry: step(GANN_STEPS.sell.below),
          avg: step(GANN_STEPS.sell.avg),
          sl: step(GANN_STEPS.sell.sl),
          t1: step(GANN_STEPS.sell.t1),
          t2: step(GANN_STEPS.sell.t2),
          t3: step(GANN_STEPS.sell.t3)
        }
      };
      setGannLevels(levels);
    } else {
      // Volatility based formula
      const volMultiplier = 0.015 * multiplier; // baseline volatility percentage
      
      const levels: GannLevels = {
        buy: {
          entry: calcPrice * (1 + volMultiplier),
          avg: calcPrice * (1 + volMultiplier * 0.75),
          sl: calcPrice * (1 - volMultiplier * 0.5),
          t1: calcPrice * (1 + volMultiplier * 1.5),
          t2: calcPrice * (1 + volMultiplier * 2.25),
          t3: calcPrice * (1 + volMultiplier * 3.5)
        },
        sell: {
          entry: calcPrice * (1 - volMultiplier),
          avg: calcPrice * (1 - volMultiplier * 0.75),
          sl: calcPrice * (1 + volMultiplier * 0.5),
          t1: calcPrice * (1 - volMultiplier * 1.5),
          t2: calcPrice * (1 - volMultiplier * 2.25),
          t3: calcPrice * (1 - volMultiplier * 3.5)
        }
      };
      setGannLevels(levels);
    }
  }, [calcPrice, multiplier, levelTab]);

  // ----------------------------------------------------
  // Local breakout alerts monitoring loop
  // ----------------------------------------------------
  useEffect(() => {
    if (!currentStock || !alertPrice) return;
    const parsedAlertPrice = parseFloat(alertPrice);
    if (isNaN(parsedAlertPrice)) return;

    const livePrice = currentStock.price;
    const now = Date.now();
    const lastAlertTime = lastAlertTimeRef.current[currentStock.symbol] || 0;

    if (now - lastAlertTime > 15000) {
      if (livePrice >= parsedAlertPrice) {
        setAlertStatusClass('alert-active-buy');
        speakVoiceAlert(`Alert! ${currentStock.symbol} crossed ${parsedAlertPrice}`);
        spawnToast('🚀 BREAKOUT ALERT', `${currentStock.symbol} crossed above target ₹${parsedAlertPrice}!`, 'alert');
        lastAlertTimeRef.current[currentStock.symbol] = now;
      } else if (livePrice <= parsedAlertPrice) {
        setAlertStatusClass('alert-active-sell');
        speakVoiceAlert(`Alert! ${currentStock.symbol} fell below ${parsedAlertPrice}`);
        spawnToast('📉 BREAKDOWN ALERT', `${currentStock.symbol} fell below target ₹${parsedAlertPrice}!`, 'alert');
        lastAlertTimeRef.current[currentStock.symbol] = now;
      }
    }
  }, [tickers, alertPrice, currentStock]);

  const handleRegisterAlert = () => {
    if (!alertPrice || !currentStock) return;
    const priceNum = parseFloat(alertPrice);
    if (isNaN(priceNum)) return;

    if (socketRef.current && isConnected) {
      socketRef.current.emit('set-alert', { symbol: currentStock.symbol, alertPrice: priceNum });
      spawnToast('🔔 Server Alert Registered', `Breakout alert configured for ${currentStock.symbol} at ₹${priceNum}.`, 'buy');
    } else {
      spawnToast('ℹ️ Local Alert Active', `Local breakout observer saved for ${currentStock.symbol} at ₹${priceNum}.`, 'buy');
    }
  };

  // WhatsApp Level Sharing function
  const handleShareWhatsApp = () => {
    if (!currentStock || !gannLevels) return;
    const emoji = currentStock.pChange >= 0 ? '🟢' : '🔴';
    const arrow = currentStock.pChange >= 0 ? '▲' : '▼';
    
    const message = `*CHART SMART LEVELS - ${currentStock.symbol}*\n` +
      `Live Price: ₹${currentStock.price.toFixed(2)} (${arrow} ${currentStock.pChange.toFixed(2)}%)\n\n` +
      `*🟢 BUY ABOVE: ₹${gannLevels.buy.entry.toFixed(2)}*\n` +
      `- Avg: ₹${gannLevels.buy.avg.toFixed(2)}\n` +
      `- Stoploss: ₹${gannLevels.buy.sl.toFixed(2)}\n` +
      `- Target 1: ₹${gannLevels.buy.t1.toFixed(2)}\n` +
      `- Target 2: ₹${gannLevels.buy.t2.toFixed(2)}\n` +
      `- Target 3: ₹${gannLevels.buy.t3.toFixed(2)}\n\n` +
      `*🔴 SELL BELOW: ₹${gannLevels.sell.entry.toFixed(2)}*\n` +
      `- Avg: ₹${gannLevels.sell.avg.toFixed(2)}\n` +
      `- Stoploss: ₹${gannLevels.sell.sl.toFixed(2)}\n` +
      `- Target 1: ₹${gannLevels.sell.t1.toFixed(2)}\n` +
      `- Target 2: ₹${gannLevels.sell.t2.toFixed(2)}\n` +
      `- Target 3: ₹${gannLevels.sell.t3.toFixed(2)}\n\n` +
      `_Calculated via Chart Smart Jyoti Mathematical Formula_`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank');
  };

  // Filter lists
  const tickerList = Object.values(tickers) as TickerData[];
  
  const searchedTickers = tickerList.filter(t => 
    t.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const gainers = searchedTickers.filter(s => s.pChange >= 0).sort((a, b) => b.pChange - a.pChange);
  const losers = searchedTickers.filter(s => s.pChange < 0).sort((a, b) => a.pChange - b.pChange);
  const favList = searchedTickers.filter(s => favorites.includes(s.symbol));

  const totalFavCount = tickerList.filter(s => favorites.includes(s.symbol)).length;

  let activeListToDisplay = [];
  if (sidebarTab === 'buy') activeListToDisplay = gainers;
  else if (sidebarTab === 'sell') activeListToDisplay = losers;
  else activeListToDisplay = favList;

  // Multiplier button configuration
  const multipliersList = [
    1, 1.25, 2, 3, 4, 8, 16, 32, 64
  ];

  // Base price selectors
  const priceSourceOptions = [
    'Y.Close', 'Y.High', 'Y.Low', 'T.Open', 'T.High', 'T.Low',
    'PM.High', 'PM.Low', '52W High', '52W Low', 'Live', 'Custom'
  ];

  // 10 Compact Cards config
  const cardFields = [
    { label: 'Y.OPEN', value: currentStock?.o, colorClass: 'text-[#8b5cf6]' },
    { label: 'Y.HIGH', value: currentStock?.h, colorClass: 'text-[#00ff9f]' },
    { label: 'Y.LOW', value: currentStock?.l, colorClass: 'text-[#ff4a4a]' },
    { label: 'Y.CLOSE', value: currentStock?.c, colorClass: 'text-[#06b6d4]' },
    { label: 'T.HIGH', value: currentStock?.tHigh, colorClass: 'text-neutral-400' },
    { label: 'T.LOW', value: currentStock?.tLow, colorClass: 'text-neutral-400' },
    { label: 'PM.HIGH', value: currentStock?.pmHigh, colorClass: 'text-neutral-500' },
    { label: 'PM.LOW', value: currentStock?.pmLow, colorClass: 'text-neutral-500' },
    { label: '52W HIGH', value: currentStock?.wHigh, colorClass: 'text-neutral-500' },
    { label: '52W LOW', value: currentStock?.wLow, colorClass: 'text-neutral-500' },
  ];

  return (
    <div id="mainApp" className="flex flex-col h-screen bg-[#030615] text-white overflow-hidden font-sans select-none">
      
      {/* ----------------------------------------------------
          APPLICATION HEADER (MATCHING SCREENSHOT)
          ---------------------------------------------------- */}
      <header className="flex justify-between items-center py-3.5 px-6 bg-[#040920] border-b border-[#0d163a] shadow-md z-10">
        <div className="flex items-center gap-3">
          {/* Custom Launcher Logo */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#06b6d4] to-[#8b5cf6] flex items-center justify-center shadow-lg shadow-purple-500/20">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-[17px] font-black tracking-wider text-white uppercase font-display flex items-center gap-2">
              CHART SMART JYOTI
            </h1>
            {currentUser.username === 'admin' && (
              <span className="text-[9px] uppercase font-mono tracking-widest text-[#8b5cf6]/80 block -mt-1 font-semibold">
                Admin preview mode
              </span>
            )}
          </div>
        </div>

        {/* Action Widgets Bar */}
        <div className="flex items-center gap-3">
          {/* LIVE Pulsing badge */}
          <div className="flex items-center gap-1.5 bg-[#052b21] border border-[#0d6e53] px-3 py-1.5 rounded-full">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00ff9f] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00ff9f]"></span>
            </span>
            <span className="text-[11px] font-extrabold uppercase font-mono text-[#00ff9f] tracking-wider">
              LIVE
            </span>
          </div>

          {/* ADMIN Desk Trigger (for Admin user) */}
          {currentUser.username === 'admin' ? (
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1.5 bg-[#12133a] hover:bg-[#1a1b5c] border border-[#8b5cf6]/40 text-[11px] font-bold py-1.5 px-3.5 rounded-full cursor-pointer text-[#a78bfa] transition uppercase tracking-wider font-mono shadow-md shadow-purple-950/20"
            >
              <Users className="w-3.5 h-3.5" />
              <span>ADMIN</span>
            </button>
          ) : (
            <div className="bg-[#121330] border border-neutral-800 text-[10px] py-1.5 px-3 rounded-full font-mono text-neutral-400">
              ⚡ trial status active
            </div>
          )}

          {/* Navy theme indicator badge */}
          <div className="hidden md:flex items-center gap-1 bg-[#091530] border border-[#1b2f68] text-[#38bdf8] text-[11px] font-extrabold py-1.5 px-3 rounded-full font-mono uppercase tracking-widest">
            <Sparkles className="w-3 h-3" />
            <span>Navy</span>
          </div>

          {/* Sound Synthesizer control */}
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              spawnToast(next ? '🔊 Voice Alerts On' : '🔇 Muted', next ? 'Voice synthesis is fully enabled.' : 'Breakout voice synthesis disabled.', 'buy');
            }}
            className="bg-[#0b0e24] hover:bg-[#141a45] border border-[#1d265a] p-2 rounded-full cursor-pointer transition text-neutral-300"
            title={soundEnabled ? 'Disable Voice Synthesis' : 'Enable Voice Synthesis'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#06b6d4]" /> : <VolumeX className="w-4 h-4 text-[#ff4a4a]" />}
          </button>

          {/* Manual Real-Time Refresh */}
          <button
            onClick={handleForceRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 bg-[#0b0e24] hover:bg-[#141a45] border border-[#1d265a] text-[11px] font-bold py-1.5 px-3 rounded-full cursor-pointer transition text-neutral-300 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-neutral-400 ${isRefreshing ? 'animate-spin text-[#8b5cf6]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Master Reset Button ("Rest") */}
          <button
            onClick={handleResetDashboard}
            className="flex items-center gap-1.5 bg-[#0b0e24] hover:bg-yellow-950/30 hover:text-yellow-400 border border-[#1d265a] hover:border-yellow-900/40 text-[11px] font-bold py-1.5 px-3.5 rounded-full cursor-pointer transition text-neutral-400"
            title="Reset custom symbols, text size, and restore default workspace parameters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Workspace</span>
          </button>

          {/* Log Out */}
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 bg-[#0b0e24] hover:bg-red-950/40 hover:text-red-400 border border-[#1d265a] hover:border-red-900/50 text-[11px] font-bold py-1.5 px-3.5 rounded-full cursor-pointer transition text-neutral-400"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* ----------------------------------------------------
          LAYOUT FRAMEWORK
          ---------------------------------------------------- */}
      <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
        
        {/* SIDEBAR: TICKER DIRECTORY (MATCHING SCREENSHOT) */}
        <aside className="w-full lg:w-[330px] bg-[#020512] border-b lg:border-b-0 lg:border-r border-[#0d163a] flex flex-col h-[320px] lg:h-auto">
          
          {/* Signal Selection Tabs */}
          <div className="flex border-b border-[#0d163a] p-1 bg-[#040920]">
            <button
              onClick={() => setSidebarTab('buy')}
              className={`flex-1 py-2 text-center cursor-pointer font-extrabold text-[11px] tracking-wider uppercase rounded transition ${
                sidebarTab === 'buy'
                  ? 'bg-[#052b21] border border-[#0d6e53] text-[#00ff9f]'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              🟢 Buy
            </button>
            <button
              onClick={() => setSidebarTab('sell')}
              className={`flex-1 py-2 text-center cursor-pointer font-extrabold text-[11px] tracking-wider uppercase rounded transition ${
                sidebarTab === 'sell'
                  ? 'bg-[#2d0f1a] border border-[#751c33] text-[#ff4a4a]'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              🔴 Sell
            </button>
            <button
              onClick={() => setSidebarTab('fav')}
              className={`flex-1 py-2 text-center cursor-pointer font-extrabold text-[11px] tracking-wider uppercase rounded transition flex items-center justify-center gap-1 ${
                sidebarTab === 'fav'
                  ? 'bg-[#181135] border border-[#5839b3] text-[#a78bfa]'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <Star className="w-3 h-3 fill-current" />
              <span>Fav {totalFavCount > 0 ? totalFavCount : ''}</span>
            </button>
          </div>

          {/* Search Field inside Sidebar */}
          <div className="p-2.5 bg-[#030616] border-b border-[#0d163a] flex items-center relative">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-5" />
            <input
              type="text"
              placeholder="Search ticker symbol..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#070b24] border border-[#162153] pl-8 pr-3 py-1.5 rounded-lg text-xs font-semibold text-white focus:outline-none focus:border-[#8b5cf6] placeholder-neutral-500 transition"
            />
          </div>

          {/* Add Custom Stock Input (Custom Tab / Search feature) */}
          <form onSubmit={handleAddCustomStock} className="p-2.5 bg-[#030616] border-b border-[#0d163a] flex gap-1.5 items-center">
            <input
              type="text"
              placeholder="Add custom symbol (e.g. RELIANCE)..."
              value={customStockInput}
              onChange={(e) => setCustomStockInput(e.target.value)}
              className="flex-1 bg-[#070b24] border border-[#162153] px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white focus:outline-none focus:border-[#8b5cf6] placeholder-neutral-500 transition uppercase"
            />
            <button
              type="submit"
              disabled={customStockLoading}
              className="bg-[#5c2bc7] hover:bg-[#8b5cf6] disabled:bg-neutral-800 text-white font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg tracking-wider uppercase transition flex items-center justify-center cursor-pointer min-w-[50px] shrink-0"
              title="Click to search and add any stock ticker to calculations and reports"
            >
              {customStockLoading ? '...' : 'ADD'}
            </button>
          </form>

          {/* Stocks scroll list */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#09102b] bg-[#020512]">
            {activeListToDisplay.length === 0 ? (
              <div className="p-8 text-center text-neutral-600 text-[11px] font-mono tracking-widest uppercase">
                No matched tickers
              </div>
            ) : (
              activeListToDisplay.map((stock) => {
                const isSelected = stock.symbol === selectedSymbol;
                const isGainer = stock.pChange >= 0;
                const isFav = favorites.includes(stock.symbol);
                
                return (
                  <div
                    key={stock.symbol}
                    onClick={() => setSelectedSymbol(stock.symbol)}
                    className={`flex justify-between items-center px-4 py-3 cursor-pointer transition border-l-4 ${
                      isSelected
                        ? 'bg-[#0a113a]/80 border-l-[#8b5cf6]'
                        : isGainer 
                          ? 'hover:bg-[#040e24] border-l-[#00ff9f]/30' 
                          : 'hover:bg-[#1a0815] border-l-[#ff4a4a]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {/* Star icon to toggle favorite */}
                      <button 
                        onClick={(e) => toggleFavorite(stock.symbol, e)}
                        className="p-1 text-neutral-600 hover:text-amber-400 transition"
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-neutral-500'}`} />
                      </button>
                      <div>
                        <span className="block font-extrabold text-white text-[12px] tracking-wide uppercase">
                          {stock.symbol}
                        </span>
                        <span className="text-[10px] text-neutral-400 font-mono">
                          ₹{stock.price.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded border ${
                      isGainer 
                        ? 'text-[#00ff9f] border-[#0d6e53]/30 bg-[#052b21]/40' 
                        : 'text-[#ff4a4a] border-[#751c33]/30 bg-[#2d0f1a]/40'
                    }`}>
                      {isGainer ? '▲' : '▼'} {Math.abs(stock.pChange).toFixed(2)}%
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* MAIN DESK PANEL */}
        <main className="flex-1 p-5 overflow-y-auto space-y-5 bg-[#030615] lg:h-full">
          
          {/* HEADER ROW: SELECTED STOCK DETAILS */}
          <div className="bg-[#050b24] border border-[#111e4f] rounded-xl px-5 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-lg">
            <div>
              <span className="text-[9px] uppercase tracking-widest text-[#8b5cf6] font-mono font-extrabold block">
                Selected Stock Formula calculations
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <h2 className="text-lg font-black tracking-tight text-white uppercase font-display">
                  {currentStock.symbol}
                </h2>
                <span className="text-xs text-neutral-400 font-mono">
                  ({currentStock.symbol === 'NIFTY 50' ? '^NSEI' : `${currentStock.symbol}.NS`})
                </span>
                <span className={`text-sm font-extrabold font-mono ml-2 ${currentStock.pChange >= 0 ? 'text-[#00ff9f]' : 'text-[#ff4a4a]'}`}>
                  ₹{currentStock.price.toFixed(2)}
                </span>
                <span className={`text-xs font-mono font-semibold ${currentStock.pChange >= 0 ? 'text-[#00ff9f]' : 'text-[#ff4a4a]'}`}>
                  {currentStock.pChange >= 0 ? '▲' : '▼'} {Math.abs(currentStock.pChange).toFixed(2)}%
                </span>
              </div>
            </div>
            
            <div className="text-left md:text-right">
              <span className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest block">
                Real-Time Feeds
              </span>
              <span className="text-xs font-mono font-medium text-neutral-300 mt-1 flex items-center gap-1 md:justify-end">
                <Clock className="w-3.5 h-3.5 text-[#06b6d4]" />
                Updated: {new Date(currentStock.updatedAt).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* 10 COMPACT OHLC GRID (MATCHING SCREENSHOT) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-10 gap-2.5">
            {cardFields.map((card, idx) => (
              <div 
                key={idx} 
                className="bg-[#04081c]/80 border border-[#0f1b4c] hover:border-[#1e3488] rounded-lg p-3 text-center transition flex flex-col justify-between shadow"
              >
                <span className="text-[9px] text-neutral-500 font-mono font-extrabold uppercase tracking-wider block">
                  {card.label}
                </span>
                <span className={`text-[12px] font-black font-mono mt-1.5 block ${card.colorClass}`}>
                  {card.value && card.value > 0 ? `₹${card.value.toFixed(2)}` : '—'}
                </span>
              </div>
            ))}
          </div>

          {/* CHART SMART LEVELS CALCULATION PANEL */}
          <div className="bg-[#04081c] border border-[#0e1948] rounded-xl p-5 shadow-xl">
            
            {/* Chart Smart Levels Tab header row (Matching Screenshot) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#0d163a] gap-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">🔮</span>
                <h3 className="text-sm font-black text-white uppercase tracking-wider font-display">
                  CHART SMART LEVELS
                </h3>
              </div>

              {/* Middle tabs "Smart Levels" and "Volatility" */}
              <div className="flex p-0.5 bg-[#020512] rounded-lg border border-[#162153]">
                <button
                  onClick={() => setLevelTab('smart')}
                  className={`py-1.5 px-4 rounded-md text-[11px] font-extrabold uppercase tracking-wider transition cursor-pointer ${
                    levelTab === 'smart'
                      ? 'bg-[#8b5cf6] text-white shadow-lg'
                      : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  ✨ Smart Levels
                </button>
                <button
                  onClick={() => setLevelTab('volatility')}
                  className={`py-1.5 px-4 rounded-md text-[11px] font-extrabold uppercase tracking-wider transition cursor-pointer ${
                    levelTab === 'volatility'
                      ? 'bg-[#8b5cf6] text-white shadow-lg'
                      : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  📈 Volatility
                </button>
              </div>

              {/* 52W indicators + WhatsApp Share button (Matching Screenshot) */}
              <div className="flex items-center gap-3">
                {/* 52W High Badges */}
                <div className="flex items-center gap-2 bg-[#020512] border border-[#162153] rounded-lg p-1.5">
                  <div className="text-center px-1.5 border-r border-[#162153]">
                    <div className="text-[7px] text-neutral-500 uppercase font-mono tracking-wider">52W High</div>
                    <div className="text-[10px] font-mono text-[#00ff9f] font-bold">
                      {currentStock?.wHigh ? `₹${currentStock.wHigh.toFixed(2)}` : '—'}
                    </div>
                  </div>
                  <div className="text-center px-1.5">
                    <div className="text-[7px] text-neutral-500 uppercase font-mono tracking-wider">52W Low</div>
                    <div className="text-[10px] font-mono text-[#ff4a4a] font-bold">
                      {currentStock?.wLow ? `₹${currentStock.wLow.toFixed(2)}` : '—'}
                    </div>
                  </div>
                </div>

                {/* WhatsApp Button */}
                <button
                  onClick={handleShareWhatsApp}
                  className="flex items-center gap-1.5 bg-[#052b21] hover:bg-[#0d4a3b] border border-[#0d6e53] text-[11px] font-extrabold text-[#00ff9f] py-2 px-4 rounded-lg cursor-pointer transition shadow shadow-emerald-950/40"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#00ff9f]" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>

            {/* Calculations and Tables Section */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-5">
              
              {/* Left Column: Input Form (Matching layout perfectly) */}
              <div className="space-y-4">
                
                {/* Symbol Box */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-neutral-400">
                    SYMBOL
                  </label>
                  <input
                    type="text"
                    value={selectedSymbol}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setSelectedSymbol(val);
                    }}
                    placeholder="Enter ticker symbol..."
                    className="w-full bg-[#030612] border border-[#162153] text-white font-extrabold px-4 py-2.5 rounded-lg text-sm uppercase tracking-wider focus:outline-none focus:border-[#8b5cf6]"
                  />
                </div>

                {/* Price source selection buttons (Toggles instead of raw dropdown) */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-neutral-400">
                    BASE PRICE SOURCE
                  </label>
                  <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#020512] border border-[#121c47] rounded-xl">
                    {priceSourceOptions.map((src) => {
                      const isActive = basePriceSource === src;
                      return (
                        <button
                          key={src}
                          onClick={() => handlePriceSourceSelect(src)}
                          className={`py-1 px-2.5 rounded text-[10px] font-bold uppercase transition tracking-wider ${
                            isActive
                              ? 'bg-[#8b5cf6] text-white shadow-md'
                              : 'bg-[#060a1f] text-neutral-400 hover:text-white hover:bg-[#0c1236]'
                          }`}
                        >
                          {src}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Calculation Price box with Hide/Show switch */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-neutral-400">
                    CALCULATION PRICE
                  </label>
                  <div className="flex gap-2">
                    <input
                      type={isPriceHidden ? 'password' : 'number'}
                      value={calcPrice || ''}
                      onChange={(e) => {
                        setBasePriceSource('Custom');
                        setCalcPrice(Number(e.target.value));
                      }}
                      step="0.05"
                      className="flex-1 bg-[#030612] border border-[#162153] text-white font-mono px-4 py-2.5 rounded-lg text-sm font-bold focus:outline-none focus:border-[#8b5cf6]"
                    />
                    <button
                      onClick={() => setIsPriceHidden(!isPriceHidden)}
                      className="bg-[#0b102b] hover:bg-[#162057] border border-[#1d2b70] text-neutral-300 font-bold px-3 rounded-lg text-xs flex items-center gap-1 transition"
                      title={isPriceHidden ? 'Show Price' : 'Hide Price'}
                    >
                      {isPriceHidden ? <Eye className="w-4 h-4 text-[#06b6d4]" /> : <EyeOff className="w-4 h-4 text-neutral-400" />}
                      <span>{isPriceHidden ? 'Show' : 'Hide'}</span>
                    </button>
                  </div>
                </div>

                {/* Step multipliers button Matrix (Matching screenshot exactly) */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-neutral-400">
                    MULTIPLIER
                  </label>
                  <div className="grid grid-cols-6 gap-1.5 p-2 bg-[#020512] border border-[#121c47] rounded-xl">
                    {multipliersList.map((m) => {
                      const isActive = multiplier === m;
                      return (
                        <button
                          key={m}
                          onClick={() => setMultiplier(m)}
                          className={`py-1.5 px-1 rounded text-[10px] font-mono font-bold transition text-center ${
                            isActive
                              ? 'bg-[#06b6d4] text-black shadow-md shadow-cyan-950/50 font-black'
                              : 'bg-[#060a1f] text-neutral-400 hover:text-white hover:bg-[#0c1236]'
                          }`}
                        >
                          {getMultiplierLabel(m)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Real-time Breakout alerts */}
                <div className="space-y-1.5 bg-[#030612] p-3 border border-[#121c47] rounded-xl">
                  <label className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-[#a78bfa] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-[#a78bfa]" />
                    <span>⚠️ BREAKOUT ALERT PRICE</span>
                  </label>
                  <div className="flex gap-2 mt-1">
                    <input
                      type="number"
                      value={alertPrice}
                      onChange={(e) => setAlertPrice(e.target.value)}
                      placeholder="Enter price for alert..."
                      step="0.05"
                      className={`flex-1 bg-black border border-[#162153] text-white font-mono px-3.5 py-2 rounded-lg text-xs focus:outline-none focus:border-[#8b5cf6] ${
                        alertStatusClass === 'alert-active-buy' 
                          ? 'border-emerald-500 shadow-md shadow-emerald-950/40 glow-emerald-pulse' 
                          : alertStatusClass === 'alert-active-sell'
                            ? 'border-red-500 shadow-md shadow-red-950/40 glow-red-pulse'
                            : ''
                      }`}
                    />
                    <button
                      onClick={handleRegisterAlert}
                      className="bg-[#8b5cf6] hover:bg-[#784ed1] text-white font-extrabold px-4 rounded-lg text-[10px] uppercase tracking-wider transition cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-white" />
                      <span>Set Alert</span>
                    </button>
                  </div>
                </div>

                {/* Calculate Levels Button */}
                <button
                  onClick={() => {
                    if (calcPrice && calcPrice > 0) {
                      spawnToast('🔮 Formula Recalculated', `Calculated levels for ${selectedSymbol} using base price ₹${calcPrice} at ${getMultiplierLabel(multiplier)} multiplier.`, 'buy');
                    }
                  }}
                  className="w-full bg-[#8b5cf6] hover:bg-[#7641ea] active:bg-[#6a36dd] text-white font-black py-3 px-4 rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-purple-950/40 hover:shadow-purple-500/10 transition duration-150"
                >
                  ✨ CALCULATE LEVELS
                </button>
              </div>

              {/* Right Column: Display of Levels (Green and Red columns with dotted lines) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* BUY GRIDS */}
                <div className="bg-[#04081c]/80 border border-[#0e1948]/80 rounded-xl p-4.5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center border-b border-[#0f3224]/80 pb-2 mb-3.5">
                      <h4 className="text-xs font-black text-[#00ff9f] tracking-widest uppercase flex items-center gap-1">
                        <span>📈 BUY</span>
                      </h4>
                      <span className="text-[8px] font-mono font-bold bg-[#052b21] text-[#00ff9f] border border-[#0d6e53]/40 px-2 py-0.5 rounded-full uppercase tracking-widest">
                        bullish
                      </span>
                    </div>

                    <div className="space-y-4 font-mono">
                      <div className="flex items-center text-xs">
                        <span className="text-neutral-500 font-semibold pr-1 shrink-0">Entry</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-extrabold text-[#00ff9f] shrink-0 text-[13px]">
                          {gannLevels ? gannLevels.buy.entry.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs">
                        <span className="text-neutral-500 font-semibold pr-1 shrink-0">Avg</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-white shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.buy.avg.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs">
                        <span className="text-red-400/80 font-bold pr-1 shrink-0">Stoploss</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-extrabold text-[#ff4a4a] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.buy.sl.toFixed(2) : '—'}
                        </span>
                      </div>
                      
                      <div className="h-px bg-[#0c1236]/80 my-2"></div>

                      <div className="flex items-center text-xs text-[#00ff9f]">
                        <span className="text-[#00ff9f]/70 font-semibold pr-1 shrink-0">Tgt 1</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#00ff9f] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.buy.t1.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs text-[#00ff9f]">
                        <span className="text-[#00ff9f]/70 font-semibold pr-1 shrink-0">Tgt 2</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#00ff9f] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.buy.t2.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs text-[#00ff9f]">
                        <span className="text-[#00ff9f]/70 font-semibold pr-1 shrink-0">Tgt 3</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#00ff9f] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.buy.t3.toFixed(2) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 bg-[#052b21]/20 border border-[#0d6e53]/30 rounded-lg p-2.5 text-center text-[10px] text-neutral-400 leading-relaxed">
                    Take positions only if pricing holds firmly above entry levels on 5-min intervals.
                  </div>
                </div>

                {/* SELL GRIDS */}
                <div className="bg-[#04081c]/80 border border-[#0e1948]/80 rounded-xl p-4.5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center border-b border-[#3c0c16]/80 pb-2 mb-3.5">
                      <h4 className="text-xs font-black text-[#ff4a4a] tracking-widest uppercase flex items-center gap-1">
                        <span>📉 SELL</span>
                      </h4>
                      <span className="text-[8px] font-mono font-bold bg-[#2d0f1a] text-[#ff4a4a] border border-[#751c33]/40 px-2 py-0.5 rounded-full uppercase tracking-widest">
                        bearish
                      </span>
                    </div>

                    <div className="space-y-4 font-mono">
                      <div className="flex items-center text-xs">
                        <span className="text-neutral-500 font-semibold pr-1 shrink-0">Entry</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-extrabold text-[#ff4a4a] shrink-0 text-[13px]">
                          {gannLevels ? gannLevels.sell.entry.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs">
                        <span className="text-neutral-500 font-semibold pr-1 shrink-0">Avg</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-white shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.sell.avg.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs">
                        <span className="text-emerald-400/80 font-bold pr-1 shrink-0">Stoploss</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-extrabold text-[#00ff9f] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.sell.sl.toFixed(2) : '—'}
                        </span>
                      </div>
                      
                      <div className="h-px bg-[#0c1236]/80 my-2"></div>

                      <div className="flex items-center text-xs text-[#ff4a4a]">
                        <span className="text-[#ff4a4a]/70 font-semibold pr-1 shrink-0">Tgt 1</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#ff4a4a] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.sell.t1.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs text-[#ff4a4a]">
                        <span className="text-[#ff4a4a]/70 font-semibold pr-1 shrink-0">Tgt 2</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#ff4a4a] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.sell.t2.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs text-[#ff4a4a]">
                        <span className="text-[#ff4a4a]/70 font-semibold pr-1 shrink-0">Tgt 3</span>
                        <div className="flex-1 border-b border-dashed border-neutral-800/80 mx-1"></div>
                        <span className="font-bold text-[#ff4a4a] shrink-0 text-[12px]">
                          {gannLevels ? gannLevels.sell.t3.toFixed(2) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 bg-[#2d0f1a]/20 border border-[#751c33]/30 rounded-lg p-2.5 text-center text-[10px] text-neutral-400 leading-relaxed">
                    Trigger shorts strictly if market breaks and stays below entry levels under 5-min cycles.
                  </div>
                </div>

              </div>

            </div>

          </div>

          {/* 📰 REAL-TIME MARKET CATALYST NEWS */}
          <div className="bg-[#04081c] border border-[#0e1948] rounded-xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#0d163a] pb-3.5 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#1e293b] flex items-center justify-center">
                  <Newspaper className="w-4 h-4 text-[#06b6d4]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider font-display">
                      MARKET CATALYST NEWS
                    </h3>
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-[9px] text-emerald-400 font-extrabold uppercase tracking-widest">
                      Live Catalysts
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 font-medium">
                    Sector-specific high-impact news & F&O breakout drivers
                  </p>
                </div>
              </div>

              {/* Sentiment filters */}
              <div className="flex items-center gap-1 bg-[#020512] p-1 rounded-lg border border-[#162153]">
                {(['all', 'bullish', 'neutral', 'bearish'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setNewsFilter(filter)}
                    className={`px-3 py-1 rounded text-[9px] font-black uppercase tracking-wider transition cursor-pointer ${
                      newsFilter === filter
                        ? 'bg-[#101b4c] text-white border border-[#1e2e6d]'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-900/40 border border-transparent'
                    }`}
                  >
                    {filter === 'all'
                      ? 'All'
                      : filter === 'bullish'
                      ? '🟢 Bullish'
                      : filter === 'neutral'
                      ? '⚪ Neutral'
                      : '🔴 Bearish'}
                  </button>
                ))}
              </div>
            </div>

            {/* News Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getMarketCatalysts(selectedSymbol)
                .filter(item => newsFilter === 'all' || item.sentiment === newsFilter)
                .map((news) => {
                  const isHighImpact = news.impact === 'HIGH';
                  return (
                    <div
                      key={news.id}
                      className={`group p-4 rounded-xl border transition-all duration-300 flex flex-col justify-between ${
                        isHighImpact
                          ? 'bg-gradient-to-br from-[#0a1128] to-[#04081c] border-amber-500/30 hover:border-amber-500/50 shadow-md shadow-amber-950/10'
                          : 'bg-[#020512]/60 border-[#101b4c]/60 hover:border-[#162153]'
                      }`}
                    >
                      <div className="space-y-2">
                        {/* Tags */}
                        <div className="flex items-center justify-between text-[9px] font-bold">
                          <div className="flex items-center gap-1.5">
                            <span className="text-neutral-400 bg-neutral-900/60 px-2 py-0.5 rounded border border-neutral-800">
                              {news.source}
                            </span>
                            <span className="text-neutral-500">{news.time}</span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <span className={`px-2 py-0.5 rounded uppercase tracking-wider text-[8px] font-extrabold ${
                              news.sentiment === 'bullish' 
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                : news.sentiment === 'bearish'
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                : 'bg-neutral-500/10 text-neutral-400 border border-neutral-500/20'
                            }`}>
                              {news.sentiment}
                            </span>
                            <span className={`px-2 py-0.5 rounded uppercase tracking-wider text-[8px] font-extrabold ${
                              isHighImpact 
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {news.impact} IMPACT
                            </span>
                          </div>
                        </div>

                        {/* Title & Desc */}
                        <h4 className="text-xs font-bold text-white group-hover:text-[#06b6d4] transition duration-200 leading-snug">
                          {news.title}
                        </h4>
                        <p className="text-[11px] text-neutral-400 leading-relaxed">
                          {news.description}
                        </p>

                        {/* High Impact Stocks (Kon konse stocks pe high impact hoga) */}
                        {news.impactedStocks && news.impactedStocks.length > 0 && (
                          <div className="pt-2.5 mt-1 border-t border-[#101b4c]/30">
                            <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
                              🎯 HIGH IMPACT ON STOCKS:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {news.impactedStocks.map((stockSym) => {
                                const isAdded = tickers[stockSym] !== undefined || ['NIFTY 50', 'BANK NIFTY', 'FINNIFTY'].includes(stockSym);
                                return (
                                  <button
                                    key={stockSym}
                                    onClick={() => {
                                      if (isAdded) {
                                        setSelectedSymbol(stockSym === 'NIFTY 50' ? 'NIFTY 50' : stockSym === 'BANK NIFTY' ? 'BANK NIFTY' : stockSym === 'FINNIFTY' ? 'FINNIFTY' : stockSym);
                                        spawnToast('🎯 Stock Selected', `Switched active charts & levels to ${stockSym}!`, 'buy');
                                      } else {
                                        // Set to custom input to make adding extremely easy
                                        setCustomStockInput(stockSym);
                                        spawnToast('💡 Custom Ticker Prepared', `We loaded "${stockSym}" in the custom stock search bar! Click "ADD" in the sidebar to activate its levels.`, 'buy');
                                      }
                                    }}
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                                      selectedSymbol === stockSym
                                        ? 'bg-[#8b5cf6] text-white border border-[#a78bfa]'
                                        : isAdded
                                          ? 'bg-[#101b4c] text-[#00ff9f] hover:bg-[#1a2d7a] border border-[#1b2b6c]'
                                          : 'bg-neutral-900 text-neutral-500 hover:bg-neutral-800 border border-neutral-800'
                                    }`}
                                    title={isAdded ? `Click to view levels for ${stockSym}` : `Click to prepare adding ${stockSym} to terminal`}
                                  >
                                    <span>{stockSym}</span>
                                    {selectedSymbol === stockSym && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Interactive Button */}
                      <div className="mt-3.5 pt-3 border-t border-[#101b4c]/40 flex items-center justify-between">
                        <span className="text-[9px] text-[#06b6d4] font-semibold flex items-center gap-1">
                          <Zap className="w-3 h-3 text-[#06b6d4] animate-pulse" />
                          <span>Trading Catalyst</span>
                        </span>
                        
                        <button
                          onClick={() => handleAskAiAboutNews(news.title)}
                          className="bg-[#101b4c] hover:bg-[#162153] active:bg-[#0c143a] text-neutral-300 hover:text-white px-2.5 py-1 rounded text-[9px] font-extrabold uppercase tracking-wider border border-[#162153] transition cursor-pointer flex items-center gap-1.5"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-[#8b5cf6]" />
                          <span>Analyze with AI</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* 🧠 SMART JYOTI AI ANALYST PANEL (TABBED ASSISTANT) */}
          <div id="ai-analyst-panel" className="bg-[#04081c] border border-[#0e1948] rounded-xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#0d163a] pb-3.5 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#06b6d4] to-[#8b5cf6] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider font-display flex items-center gap-1.5">
                    <span>SMART JYOTI AI ANALYST</span>
                  </h3>
                  <p className="text-[10px] text-neutral-400 font-medium">
                    Automated fundamental analysis & live conversational market assistance
                  </p>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {/* Font Size controls (+/-) */}
                <div className="flex items-center bg-[#101b4c] border border-[#162153] rounded-lg p-0.5" title="Report & Chat Font Size">
                  <button
                    onClick={() => setFontSize(prev => Math.max(10, prev - 1))}
                    className="px-2 py-1 text-[10px] text-neutral-400 hover:text-white cursor-pointer hover:bg-[#162153] rounded font-bold"
                    title="Decrease Font Size"
                  >
                    A-
                  </button>
                  <span className="px-1.5 text-[9px] font-mono text-[#06b6d4] font-black">
                    {fontSize}px
                  </span>
                  <button
                    onClick={() => setFontSize(prev => Math.min(20, prev + 1))}
                    className="px-2 py-1 text-[10px] text-neutral-400 hover:text-white cursor-pointer hover:bg-[#162153] rounded font-bold"
                    title="Increase Font Size"
                  >
                    A+
                  </button>
                </div>

                {/* Stop Speech Button */}
                {speakingText && (
                  <button
                    onClick={handleStopSpeech}
                    className="bg-red-950/40 text-red-400 border border-red-900/40 hover:bg-red-900/30 px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-[10px] uppercase tracking-wider font-extrabold animate-pulse shrink-0"
                    title="Stop AI voice narration immediately"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Stop Voice</span>
                  </button>
                )}

                {/* Maximize Workspace Button */}
                <button
                  onClick={() => setIsAiMaximized(true)}
                  className="bg-[#101b4c] hover:bg-[#162153] text-neutral-300 hover:text-white px-3 py-1.5 rounded-lg border border-[#162153] transition cursor-pointer flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-extrabold shrink-0"
                  title="Maximize Workspace"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#06b6d4]" />
                  <span>Separate Window</span>
                </button>

                <div className="flex p-0.5 bg-[#020512] rounded-lg border border-[#162153]">
                  <button
                    onClick={() => setAiTab('report')}
                    className={`py-1.5 px-3.5 rounded text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      aiTab === 'report' ? 'bg-[#06b6d4] text-black font-black shadow-md' : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    📊 AI Report
                  </button>
                  <button
                    onClick={() => setAiTab('chat')}
                    className={`py-1.5 px-3.5 rounded text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      aiTab === 'chat' ? 'bg-[#06b6d4] text-black font-black shadow-md' : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    💬 Chat
                  </button>
                </div>
              </div>
            </div>

            {aiTab === 'report' ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between bg-[#060a24]/50 border border-[#0d163a] p-3 rounded-lg gap-3">
                  <div className="text-[11px] text-neutral-300 leading-relaxed font-sans">
                    Analyze <span className="font-extrabold text-[#00ff9f]">{currentStock.symbol}</span> (Live: ₹{currentStock.price.toFixed(2)}) with deep fundamental metrics, bullish/bearish scenario targets, and key sector catalysts.
                  </div>
                  <button
                    onClick={handleGenerateReport}
                    disabled={isGeneratingReport}
                    className="bg-gradient-to-r from-[#06b6d4] to-[#8b5cf6] hover:opacity-90 text-white font-extrabold px-4 py-2 rounded-lg text-[10px] uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shrink-0 shadow shadow-purple-950/40"
                  >
                    {isGeneratingReport ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Generating Report...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3" />
                        <span>Generate Report</span>
                      </>
                    )}
                  </button>
                </div>

                {reportText ? (
                  <div className="space-y-2">
                    {/* Speak Report Control Panel */}
                    <div className="flex justify-between items-center bg-[#020512] px-4 py-1.5 border-x border-t border-[#0d163a] rounded-t-xl">
                      <span className="text-[9px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
                        {currentStock.symbol} Report
                      </span>
                      <button
                        onClick={() => handleToggleSpeech(reportText)}
                        className={`py-1 px-3 rounded text-[9px] font-extrabold uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
                          speakingText === reportText
                            ? 'bg-[#00ff9f]/20 text-[#00ff9f] border border-[#00ff9f]/30'
                            : 'bg-[#101b4c] text-neutral-300 hover:text-white border border-[#162153]'
                        }`}
                      >
                        {speakingText === reportText ? (
                          <>
                            <VolumeX className="w-3 h-3 text-[#00ff9f]" />
                            <span>Stop Listening</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-[#06b6d4]" />
                            <span>Listen Report (Voice)</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div 
                      style={{ fontSize: `${fontSize}px` }}
                      className="bg-[#020512] border border-[#0d163a] p-4.5 rounded-b-xl leading-relaxed max-h-[350px] overflow-y-auto custom-scrollbar whitespace-pre-wrap text-neutral-200"
                    >
                      {renderAiMarkdown(reportText)}
                    </div>
                  </div>
                ) : (
                  <div className="border border-dashed border-[#101b4c] rounded-xl p-8 text-center text-neutral-500 text-[10px] font-mono tracking-widest uppercase">
                    No analysis generated. Click above to trigger Smart Jyoti AI report for {currentStock.symbol}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col h-[320px] bg-[#020512] border border-[#0d163a] rounded-xl overflow-hidden">
                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5 custom-scrollbar">
                  {chatMessages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div 
                        style={{ fontSize: `${fontSize}px` }}
                        className={`max-w-[85%] rounded-xl px-4 py-2.5 leading-relaxed relative ${
                        msg.sender === 'user' 
                          ? 'bg-[#8b5cf6] text-white rounded-tr-none shadow-md shadow-purple-950/20' 
                          : 'bg-[#04081c] border border-[#101b4c] text-neutral-200 rounded-tl-none shadow-sm pr-9'
                      }`}>
                        {/* Audio readout voice icon for individual responses */}
                        {msg.sender === 'ai' && (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeech(msg.text)}
                            className={`absolute right-2.5 top-2.5 p-1 rounded transition cursor-pointer ${
                              speakingText === msg.text 
                                ? 'text-[#00ff9f] scale-110' 
                                : 'text-neutral-500 hover:text-neutral-300'
                            }`}
                            title={speakingText === msg.text ? "Stop Speaking" : "Listen Response"}
                          >
                            {speakingText === msg.text ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#00ff9f] animate-pulse" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
                            )}
                          </button>
                        )}
                        <div className={`font-extrabold text-[8px] uppercase tracking-widest mb-1 ${
                          msg.sender === 'user' ? 'text-purple-200' : 'text-[#06b6d4]'
                        }`}>
                          {msg.sender === 'user' ? 'You' : 'Smart Jyoti AI Analyst'}
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed">{renderAiMarkdown(msg.text)}</div>
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-[#04081c] border border-[#101b4c] rounded-xl rounded-tl-none px-4 py-3 text-xs text-neutral-400 flex items-center gap-2">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#06b6d4] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#06b6d4]"></span>
                        </span>
                        <span className="font-mono text-[10px] tracking-wider uppercase">Smart Jyoti AI is analyzing levels...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Chat Input */}
                <form onSubmit={handleSendChatMessage} className="flex p-2.5 bg-[#04081c] border-t border-[#0d163a] gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Ask Smart Jyoti AI about ${currentStock.symbol} breakouts or support levels...`}
                    className="flex-1 bg-[#020512] border border-[#162153] px-3.5 py-2 rounded-lg text-xs font-semibold text-white focus:outline-none focus:border-[#8b5cf6] placeholder-neutral-500 transition"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isChatLoading}
                    className="bg-[#8b5cf6] hover:bg-[#7641ea] active:bg-[#6a36dd] text-white font-extrabold px-4 py-2 rounded-lg text-[10px] uppercase tracking-wider transition cursor-pointer disabled:opacity-50"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* 🧠 SMART JYOTI AI MAXIMIZED WORKSPACE OVERLAY */}
          {isAiMaximized && (
            <div className="fixed inset-0 bg-[#020512]/98 backdrop-blur-xl z-50 flex flex-col p-4 sm:p-6 overflow-hidden">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#0e1948] pb-4 mb-4 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#06b6d4] to-[#8b5cf6] flex items-center justify-center shadow-lg shadow-purple-950/50">
                    <Sparkles className="w-5 h-5 text-white animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-[#06b6d4] uppercase tracking-widest bg-[#06b6d4]/10 border border-[#06b6d4]/20 px-2 py-0.5 rounded">
                        PRO WORKSPACE
                      </span>
                      <h1 className="text-sm sm:text-base font-black text-white uppercase tracking-wider font-display">
                        SMART JYOTI AI MASTER WORKSPACE
                      </h1>
                    </div>
                    <p className="text-[10px] text-neutral-400 font-medium">
                      Expanded dual-pane screen for full report auditing and persistent voice-enabled chat
                    </p>
                  </div>
                </div>

                {/* Live Stock Summary info badge inside header */}
                <div className="flex flex-wrap items-center gap-3.5 bg-[#04081c] border border-[#0e1948] px-4 py-2 rounded-xl">
                  <div>
                    <span className="text-xs font-black text-white block">{currentStock.symbol}</span>
                    <span className="text-[8px] font-mono font-bold text-neutral-400 block uppercase">Active Ticker</span>
                  </div>
                  <div className="h-6 w-px bg-[#101b4c]" />
                  <div>
                    <span className="text-xs font-mono font-black text-white block">₹{currentStock.price.toFixed(2)}</span>
                    <span className={`text-[9px] font-mono font-bold block ${currentStock.change >= 0 ? 'text-[#00ff9f]' : 'text-[#ff4a4a]'}`}>
                      {currentStock.change >= 0 ? '+' : ''}{currentStock.change.toFixed(2)} ({currentStock.pChange >= 0 ? '+' : ''}{currentStock.pChange.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="h-6 w-px bg-[#101b4c]" />
                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.speechSynthesis) {
                        window.speechSynthesis.cancel();
                      }
                      setSpeakingText(null);
                      setIsAiMaximized(false);
                    }}
                    className="bg-[#ff4a4a]/15 hover:bg-[#ff4a4a]/25 text-[#ff4a4a] border border-red-950/50 px-4 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shadow"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Close Workspace</span>
                  </button>
                </div>
              </div>

              {/* Expanded 2-Column Split Layout */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-hidden">
                
                {/* Left Column (5/12 widths): Deep Fundamental Report */}
                <div className="lg:col-span-5 bg-[#04081c] border border-[#0e1948] rounded-xl p-5 flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#0d163a] pb-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-400 text-sm">📊</span>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider font-display">
                        Detailed Fundamental Audit
                      </h3>
                    </div>
                    {reportText && (
                      <button
                        onClick={() => handleToggleSpeech(reportText)}
                        className={`py-1.5 px-3 rounded text-[9px] font-extrabold uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
                          speakingText === reportText
                            ? 'bg-[#00ff9f]/20 text-[#00ff9f] border border-[#00ff9f]/30'
                            : 'bg-[#101b4c] text-neutral-300 hover:text-white border border-[#162153]'
                        }`}
                      >
                        {speakingText === reportText ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-[#00ff9f]" />
                            <span>Stop Speech</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[#06b6d4]" />
                            <span>Speak Report</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Analyze trigger action area */}
                  <div className="flex flex-col sm:flex-row items-center justify-between bg-[#060a24]/50 border border-[#0d163a] p-3 rounded-lg gap-3 mb-4">
                    <div className="text-[11px] text-neutral-300 leading-relaxed font-sans">
                      Request Smart Jyoti AI to compile a detailed fundamental review and scenario model for <span className="font-extrabold text-[#00ff9f]">{currentStock.symbol}</span>.
                    </div>
                    <button
                      onClick={handleGenerateReport}
                      disabled={isGeneratingReport}
                      className="bg-gradient-to-r from-[#06b6d4] to-[#8b5cf6] hover:opacity-90 text-white font-extrabold px-4.5 py-2.5 rounded-lg text-[10px] uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shrink-0 shadow shadow-purple-950/40"
                    >
                      {isGeneratingReport ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating Audit...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate Report</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Report Body scrollable */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#020512] border border-[#0d163a] p-5 rounded-xl">
                    {reportText ? (
                      <div 
                        style={{ fontSize: `${fontSize}px` }}
                        className="leading-relaxed whitespace-pre-wrap font-sans text-neutral-200"
                      >
                        {renderAiMarkdown(reportText)}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 text-neutral-500 font-mono text-[10px] tracking-widest uppercase">
                        <span className="text-3xl mb-2.5">📋</span>
                        No active audit generated. Click generate above to compile real-time targets.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column (7/12 widths): Conversational Dialog Stream */}
                <div className="lg:col-span-7 bg-[#04081c] border border-[#0e1948] rounded-xl p-5 flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#0d163a] pb-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-400 text-sm">💬</span>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider font-display">
                        Interactive Market Chat Assistant
                      </h3>
                    </div>
                    <span className="text-[9px] font-mono bg-[#101b4c] text-[#06b6d4] border border-[#162153] px-3 py-1 rounded-full uppercase tracking-wider font-bold">
                      Smart Jyoti AI Pro Active
                    </span>
                  </div>

                  {/* Chat Log container */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#020512] border border-[#0d163a] rounded-xl mb-4 custom-scrollbar">
                    {chatMessages.map((msg, index) => (
                      <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div 
                          style={{ fontSize: `${fontSize}px` }}
                          className={`max-w-[85%] rounded-xl px-4 py-3.5 leading-relaxed relative ${
                          msg.sender === 'user' 
                            ? 'bg-[#8b5cf6] text-white rounded-tr-none shadow-md shadow-purple-950/20' 
                            : 'bg-[#04081c] border border-[#101b4c] text-neutral-200 rounded-tl-none shadow-sm pr-10'
                        }`}>
                          {msg.sender === 'ai' && (
                            <button
                              type="button"
                              onClick={() => handleToggleSpeech(msg.text)}
                              className={`absolute right-3 top-3 p-1 rounded transition cursor-pointer ${
                                speakingText === msg.text 
                                  ? 'text-[#00ff9f] scale-110' 
                                  : 'text-neutral-500 hover:text-neutral-300'
                              }`}
                              title={speakingText === msg.text ? "Mute" : "Listen Response"}
                            >
                              {speakingText === msg.text ? (
                                <VolumeX className="w-3.5 h-3.5 animate-pulse text-[#00ff9f]" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
                              )}
                            </button>
                          )}
                          <div className={`font-extrabold text-[8px] uppercase tracking-widest mb-1.5 ${
                            msg.sender === 'user' ? 'text-purple-200' : 'text-[#06b6d4]'
                          }`}>
                            {msg.sender === 'user' ? 'You' : 'Smart Jyoti AI Assistant'}
                          </div>
                          <div className="whitespace-pre-wrap leading-relaxed">{renderAiMarkdown(msg.text)}</div>
                        </div>
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="flex justify-start">
                        <div className="bg-[#04081c] border border-[#101b4c] rounded-xl rounded-tl-none px-4 py-3 text-xs text-neutral-400 flex items-center gap-2">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#06b6d4] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#06b6d4]"></span>
                          </span>
                          <span className="font-mono text-[10px] tracking-wider uppercase">Smart Jyoti AI is analyzing levels...</span>
                        </div>
                      </div>
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Chat Input form */}
                  <form onSubmit={handleSendChatMessage} className="flex p-2.5 bg-[#020512] border border-[#0e1948] rounded-xl gap-2.5">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Ask Smart Jyoti AI about ${currentStock.symbol} breakouts, volume catalysts, or support level holding strategies...`}
                      className="flex-1 bg-transparent px-3.5 py-2 text-xs font-semibold text-white focus:outline-none placeholder-neutral-500"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="bg-[#8b5cf6] hover:bg-[#7641ea] active:bg-[#6a36dd] text-white font-extrabold px-5 py-2 rounded-lg text-[10px] uppercase tracking-wider transition cursor-pointer disabled:opacity-50"
                    >
                      Send Message
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* BOTTOM DISCLAIMER (MATCHING SCREENSHOT) */}
          <div className="bg-[#050b24]/40 border border-[#0d163a] p-4.5 rounded-lg">
            <span className="text-[10px] text-amber-500 font-bold tracking-widest uppercase block mb-1">
              ⚠️ Disclaimer
            </span>
            <p className="text-[10px] text-neutral-500 font-sans leading-relaxed">
              CHART SMART JYOTI is for educational and informational purposes only. All calculations, levels, and signals are generated using mathematical formulas (Breakout & Volatility) on live market data from Yahoo Finance. This is <span className="text-amber-500 font-extrabold">NOT Investment advice</span>. Trading in stocks and derivatives involves substantial risk of loss. Always consult a SEBI registered financial advisor before making any investment decisions. The developers and administrators of this platform are not liable for any financial losses incurred.
            </p>
          </div>

        </main>
      </div>

      {/* TOAST POPUP DRAWER */}
      <div id="popup-container" className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5">
        {toastAlerts.map(toast => {
          let styleClass = 'border-l-neutral-400';
          let icon = 'ℹ️';
          if (toast.type === 'buy') {
            styleClass = 'border-l-[#00ff9f] shadow-lg shadow-[#00ff9f]/5 bg-[#052b21]/90 border border-[#0d6e53]/30';
            icon = '🟢';
          } else if (toast.type === 'sell') {
            styleClass = 'border-l-[#ff4a4a] shadow-lg shadow-[#ff4a4a]/5 bg-[#2d0f1a]/90 border border-[#751c33]/30';
            icon = '🔴';
          } else if (toast.type === 'alert') {
            styleClass = 'border-l-amber-500 shadow-lg shadow-amber-500/5 bg-[#1f1609]/90 border border-amber-900/30';
            icon = '🔔';
          }

          return (
            <div
              key={toast.id}
              className={`border-l-4 ${styleClass} p-4 rounded-lg min-w-[280px] max-w-sm flex flex-col animate-[slideIn_0.3s_ease-out]`}
            >
              <span className="font-extrabold text-white text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <span>{icon}</span>
                <span>{toast.title}</span>
              </span>
              <p className="text-[11px] text-neutral-300 mt-1 font-medium leading-relaxed">
                {toast.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
