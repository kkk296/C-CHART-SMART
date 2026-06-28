export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'locked';

export interface User {
  id: string;
  username: string;
  email: string;
  isTrial: boolean;
  trialExpiresAt: string; // ISO date string
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: string; // ISO date string
  createdAt: string;
}

export interface TickerData {
  symbol: string;
  price: number;
  change: number;
  pChange: number;
  o: number; // Yesterday Open (from history/chart)
  h: number; // Yesterday High
  l: number; // Yesterday Low
  c: number; // Yesterday Close
  tOpen?: number; // Today Open
  tHigh?: number; // Today High
  tLow?: number; // Today Low
  pmHigh?: number; // Pre-market / previous month / pm High
  pmLow?: number; // Pre-market / previous month / pm Low
  wHigh?: number; // 52W High
  wLow?: number; // 52W Low
  updatedAt: string;
}

export interface GannLevels {
  buy: {
    entry: number;
    avg: number;
    sl: number;
    t1: number;
    t2: number;
    t3: number;
  };
  sell: {
    entry: number;
    avg: number;
    sl: number;
    t1: number;
    t2: number;
    t3: number;
  };
}

export interface AlertRequest {
  symbol: string;
  alertPrice: number;
  type: 'above' | 'below';
}
