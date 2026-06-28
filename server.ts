import express from 'express';
import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import cron from 'node-cron';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

import {
  getUsers,
  registerUser,
  loginUser,
  verifyUserExpiry,
  checkAndExpireAllUsers,
  extendSubscription,
  manualLockUnlock,
  deleteUser
} from './server/db';

import {
  loadYesterdayOhlc,
  fetchLiveTickerData,
  getLatestTickerData,
  isOfflineModeActive,
  addCustomTicker,
  clearCustomTickers
} from './server/tickers';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Lazy-initialize GoogleGenAI to prevent startup crash if GEMINI_API_KEY is missing
  let aiClient: GoogleGenAI | null = null;
  const getAiClient = (): GoogleGenAI => {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY environment variable is not configured.');
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });
    }
    return aiClient;
  };

  // Helper to query Gemini with graceful model fallback if the primary model is experiencing 503 high demand
  const generateWithFallback = async (
    client: GoogleGenAI,
    params: { model: string; contents: any; config?: any }
  ) => {
    const modelsToTry = [
      params.model,
      'gemini-3.1-flash-lite',
      'gemini-flash-latest'
    ];
    let lastError: any = null;
    
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    for (const model of modelsToTry) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`[Smart Jyoti AI] Attempting generation: model ${model}, attempt ${attempt}/3`);
          const response = await client.models.generateContent({
            ...params,
            model
          });
          return response;
        } catch (err: any) {
          lastError = err;
          console.warn(`[Smart Jyoti AI] Model ${model} attempt ${attempt}/3 failed with: ${err.message || err}`);
          
          if (attempt < 3) {
            const waitTime = attempt * 800;
            console.log(`[Smart Jyoti AI] Progressive backoff: waiting ${waitTime}ms...`);
            await delay(waitTime);
          }
        }
      }
    }
    throw lastError;
  };

  // Create HTTP server to share between Express and Socket.io
  const server = http.createServer(app);

  // Initialize Socket.io
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Express parser middleware
  app.use(express.json());

  // ----------------------------------------------------
  // Autolock Security Middleware
  // ----------------------------------------------------
  const autolockMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required. Missing user identity header.' });
    }

    const users = getUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    // Refresh user status by validating their expiry
    const checkedUser = verifyUserExpiry(user);
    
    if (checkedUser.subscriptionStatus === 'locked' || checkedUser.subscriptionStatus === 'expired') {
      return res.status(403).json({
        success: false,
        locked: true,
        status: checkedUser.subscriptionStatus,
        message: 'Your access has been locked or has expired. Please renew your subscription or contact the administrator.'
      });
    }

    // Attach user context to the request
    (req as any).user = checkedUser;
    next();
  };

  // ----------------------------------------------------
  // PUBLIC AUTH APIS
  // ----------------------------------------------------
  app.post('/api/auth/register', (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username, email, and password.' });
    }
    const result = registerUser(username, email, password);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  });

  app.post('/api/auth/login', (req, res) => {
    const { usernameOrEmail, password } = req.body;
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username/email and password.' });
    }
    const result = loginUser(usernameOrEmail, password);
    if (!result.success) {
      return res.status(401).json(result);
    }
    res.json(result);
  });

  // ----------------------------------------------------
  // PROTECTED APIS (Subject to Auto-locking)
  // ----------------------------------------------------
  app.get('/api/me', autolockMiddleware, (req, res) => {
    const user = (req as any).user;
    res.json({ success: true, user });
  });

  app.get('/api/tickers', autolockMiddleware, (req, res) => {
    res.json({
      success: true,
      tickers: getLatestTickerData(),
      offline: isOfflineModeActive()
    });
  });

  app.get('/api/tickers/refresh', autolockMiddleware, async (req, res) => {
    try {
      const tickerUpdates = await fetchLiveTickerData();
      res.json({
        success: true,
        tickers: tickerUpdates,
        offline: isOfflineModeActive()
      });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to force refresh' });
    }
  });

  app.post('/api/tickers/add-custom', autolockMiddleware, async (req, res) => {
    try {
      const { symbol } = req.body;
      if (!symbol) {
        return res.status(400).json({ success: false, message: 'Symbol is required' });
      }
      const data = await addCustomTicker(symbol);
      res.json({
        success: true,
        ticker: data,
        tickers: getLatestTickerData()
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Failed to add custom stock' });
    }
  });

  app.post('/api/tickers/reset', autolockMiddleware, (req, res) => {
    try {
      clearCustomTickers();
      res.json({
        success: true,
        tickers: getLatestTickerData()
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: 'Failed to reset tickers' });
    }
  });

  // ----------------------------------------------------
  // GEMINI AI ASSISTANT & FUNDAMENTAL ANALYSIS APIS
  // ----------------------------------------------------
  app.post('/api/gemini/analysis', autolockMiddleware, async (req, res) => {
    try {
      const { symbol, price, change, pChange, o, h, l, c, tHigh, tLow, wHigh, wLow } = req.body;
      if (!symbol) {
        return res.status(400).json({ success: false, message: 'Missing stock symbol for analysis' });
      }

      const client = getAiClient();
      const prompt = `Perform a comprehensive, professional fundamental and technical analysis for the stock ticker "${symbol}" based on the following real-time and historical market indicators:
- Current Price: ₹${price}
- Day's Change: ${change >= 0 ? '+' : ''}${change?.toFixed(2)} (${pChange >= 0 ? '+' : ''}${pChange?.toFixed(2)}%)
- Yesterday's Close: ₹${c}
- Yesterday's Open: ₹${o}
- Yesterday's High: ₹${h}
- Yesterday's Low: ₹${l}
- Today's High: ₹${tHigh}
- Today's Low: ₹${tLow}
- 52-Week High: ₹${wHigh}
- 52-Week Low: ₹${wLow}

Requirements:
1. Overview: Provide a professional and insightful overview of this ticker's market behavior based on these metrics.
2. Scenarios: Formulate 3 distinct short-to-medium term trading scenarios: Bullish breakout trigger, Bearish breakdown level, and Neutral zone range.
3. Indian Context Drivers: Suggest 3 key fundamental drivers or catalysts that typical Indian stock market traders should monitor for this specific company (such as earnings, sector trends, macro policies).
4. Tone: Do not mention that you are an AI, keep the tone authoritative, clear, and action-oriented for professional Indian stock traders. Format the output in clean, readable markdown structure.`;

      const response = await generateWithFallback(client, {
        model: 'gemini-3.5-flash',
        contents: prompt
      });

      res.json({
        success: true,
        analysis: response.text
      });
    } catch (err: any) {
      console.error('AI Analysis Error:', err);
      res.status(500).json({ success: false, message: err.message || 'AI Assistant failed to generate analysis. Make sure GEMINI_API_KEY is configured.' });
    }
  });

  app.post('/api/gemini/chat', autolockMiddleware, async (req, res) => {
    try {
      const { symbol, message, price, pChange, chatHistory } = req.body;
      if (!message) {
        return res.status(400).json({ success: false, message: 'Message is required' });
      }

      const client = getAiClient();
      
      // Construct rich context for the chat response
      const systemInstruction = `You are "Smart Jyoti AI", an expert financial analyst assistant integrated into the "Chart Smart Jyoti" trading dashboard.
You help Indian stock market traders interpret market levels, understand technical/fundamental concepts, and plan strategies.
Context:
- The user is currently looking at the stock symbol "${symbol || 'NIFTY 50'}"
- Current Price: ₹${price || 'N/A'} (Change: ${pChange >= 0 ? '+' : ''}${pChange?.toFixed(2) || 'N/A'}%)
Rules:
- Be highly precise, concise, professional, and helpful.
- Keep the tone authoritative yet accessible to retail stock traders.
- Never state that you are an AI. Address yourself as "Smart Jyoti AI".
- Avoid giving guaranteed profit claims or direct financial advice; use appropriate risk disclosures.
- Format all equations, formulas, and levels in clear markdown list structures.`;

      const response = await generateWithFallback(client, {
        model: 'gemini-3.5-flash',
        contents: message,
        config: {
          systemInstruction
        }
      });

      res.json({
        success: true,
        reply: response.text
      });
    } catch (err: any) {
      console.error('AI Chat Error:', err);
      res.status(500).json({ success: false, message: err.message || 'AI Assistant failed to respond. Make sure GEMINI_API_KEY is configured.' });
    }
  });

  // ----------------------------------------------------
  // ADMIN CONTROL APIS (Protected: Admin username constraint)
  // ----------------------------------------------------
  const adminMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const userId = req.headers['x-user-id'] as string;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const users = getUsers();
    const user = users.find(u => u.id === userId);
    
    // Admin ID or username checks
    if (!user || user.username !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access forbidden' });
    }
    
    (req as any).admin = user;
    next();
  };

  app.get('/api/admin/users', adminMiddleware, (req, res) => {
    const users = getUsers().map(u => {
      const { passwordHash, ...safeUser } = u;
      return safeUser;
    });
    res.json({ success: true, users });
  });

  app.post('/api/admin/extend', adminMiddleware, (req, res) => {
    const { userId, days, status } = req.body;
    if (!userId || typeof days !== 'number') {
      return res.status(400).json({ success: false, message: 'Missing userId or days' });
    }
    const result = extendSubscription(userId, days, status || 'active');
    res.json(result);
  });

  app.post('/api/admin/lock', adminMiddleware, (req, res) => {
    const { userId, lock } = req.body;
    if (!userId || typeof lock !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Missing userId or lock state' });
    }
    const result = manualLockUnlock(userId, lock);
    res.json(result);
  });

  app.delete('/api/admin/users/:id', adminMiddleware, (req, res) => {
    const userId = req.params.id;
    const result = deleteUser(userId);
    res.json(result);
  });

  app.post('/api/admin/trigger-expiry-check', adminMiddleware, (req, res) => {
    const updatedCount = checkAndExpireAllUsers();
    res.json({ success: true, message: `Manual trigger complete. ${updatedCount} user accounts expired/locked.` });
  });

  // ----------------------------------------------------
  // SCHEDULED CRON JOB (Daily Expiry Check)
  // ----------------------------------------------------
  // Scheduled to run every day at midnight (00:00)
  cron.schedule('0 0 * * *', () => {
    console.log('[CRON] Initiating daily automatic subscriber expiry review...');
    const expiredCount = checkAndExpireAllUsers();
    console.log(`[CRON] Daily check finished. Expired/Locked: ${expiredCount} users.`);
    
    // Broadcast status refresh notification to all sockets
    io.emit('system-event', {
      type: 'expiry-check-completed',
      message: 'Daily security reviews completed. Sessions verified.'
    });
  });

  // ----------------------------------------------------
  // REAL-TIME STREAMING & SOCKET ALERTS ENGINE
  // ----------------------------------------------------
  // Keep track of socket-specific alerts in-memory
  const activeAlerts: Map<string, { symbol: string; alertPrice: number; triggerType: 'above' | 'below' }[]> = new Map();

  io.on('connection', (socket) => {
    console.log(`[SOCKET] Client connected: ${socket.id}`);
    
    // Push current list of stocks immediately on connection
    socket.emit('tickers-init', {
      tickers: getLatestTickerData(),
      offline: isOfflineModeActive()
    });

    // Save alert rules for this socket session
    socket.on('set-alert', (alert: { symbol: string; alertPrice: number }) => {
      if (!alert.symbol || !alert.alertPrice) return;
      
      const currentPrice = getLatestTickerData()[alert.symbol]?.price || 0;
      const triggerType = alert.alertPrice > currentPrice ? 'above' : 'below';

      let socketRules = activeAlerts.get(socket.id) || [];
      // Replace existing alert for this stock symbol on this socket connection
      socketRules = socketRules.filter(r => r.symbol !== alert.symbol);
      socketRules.push({ symbol: alert.symbol, alertPrice: alert.alertPrice, triggerType });
      activeAlerts.set(socket.id, socketRules);
      
      socket.emit('alert-saved', { success: true, symbol: alert.symbol, alertPrice: alert.alertPrice });
    });

    socket.on('clear-alert', (symbol: string) => {
      let socketRules = activeAlerts.get(socket.id) || [];
      socketRules = socketRules.filter(r => r.symbol !== symbol);
      activeAlerts.set(socket.id, socketRules);
    });

    socket.on('disconnect', () => {
      activeAlerts.delete(socket.id);
      console.log(`[SOCKET] Client disconnected: ${socket.id}`);
    });
  });

  // Background price ticker interval (runs every 15 seconds)
  const TICKER_INTERVAL_MS = 15000;
  
  // Load historical yesterday OHLC data on start, then begin fetching live quotes
  await loadYesterdayOhlc();
  
  setInterval(async () => {
    const tickerUpdates = await fetchLiveTickerData();
    
    // Broadcast updated prices to all clients
    io.emit('tickers-update', {
      tickers: tickerUpdates,
      offline: isOfflineModeActive()
    });

    // Handle in-memory socket breakout alerts
    activeAlerts.forEach((alerts, socketId) => {
      const socket = io.sockets.sockets.get(socketId);
      if (!socket) return;

      alerts.forEach(rule => {
        const livePrice = tickerUpdates[rule.symbol]?.price;
        if (!livePrice) return;

        let triggered = false;
        if (rule.triggerType === 'above' && livePrice >= rule.alertPrice) {
          triggered = true;
        } else if (rule.triggerType === 'below' && livePrice <= rule.alertPrice) {
          triggered = true;
        }

        if (triggered) {
          // Send breakout alert event to the specific client
          socket.emit('alert-triggered', {
            symbol: rule.symbol,
            alertPrice: rule.alertPrice,
            livePrice,
            triggerType: rule.triggerType
          });
          
          // Clear the alert so it triggers only once
          let updated = activeAlerts.get(socketId) || [];
          updated = updated.filter(r => r.symbol !== rule.symbol);
          activeAlerts.set(socketId, updated);
        }
      });
    });
  }, TICKER_INTERVAL_MS);


  // ----------------------------------------------------
  // FRONTEND INTEGRATION (Vite + Static Assets)
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind the unified HTTP server on port 3000
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`=================================================`);
    console.log(`🚀 J8PRO Live Magic Server online on port ${PORT}`);
    console.log(`📅 Daily account auto-locks cron scheduled.`);
    console.log(`=================================================`);
  });
}

startServer().catch(err => {
  console.error('Fatal failure launching J8PRO backend server:', err);
});
