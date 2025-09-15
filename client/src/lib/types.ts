export interface Symbol {
  id: string;
  symbol: string;
  exchange: string;
  instrumentName?: string;
  lotSize?: number;
  isActive?: boolean;
  createdAt?: Date;
}

export interface StockQuote {
  symbol: string;
  ltp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
  timestamp: Date;
}

export interface PriceData {
  id: string;
  symbolId?: string;
  timeframe: string;
  open?: string;
  high?: string;
  low?: string;
  close?: string;
  volume?: number;
  timestamp: Date;
  createdAt?: Date;
}

export interface TechnicalIndicator {
  id: string;
  symbolId?: string;
  timeframe: string;
  rsi?: string;
  macd?: string;
  macdSignal?: string;
  macdHistogram?: string;
  sma20?: string;
  ema50?: string;
  timestamp: Date;
  createdAt?: Date;
}

export interface TradingSignal {
  id: string;
  symbolId?: string;
  timeframe: string;
  signalType: string;
  entryPrice?: string;
  targetPrice?: string;
  stopLoss?: string;
  confidence?: string;
  reason?: string;
  isActive?: boolean;
  timestamp: Date;
  createdAt?: Date;
}

export interface AnalysisResult {
  id: string;
  symbolId?: string;
  timeframe: string;
  trend: string;
  signal: string;
  confidence?: string;
  analysisData?: {
    rsi?: number;
    macd?: {
      value: number;
      signal: number;
      histogram: number;
    };
    sma20?: number;
    ema50?: number;
    signals?: {
      rsi: string;
      macd: string;
      sma: string;
      ema: string;
    };
    quote?: {
      ltp: number;
      change: number;
      changePercent: number;
    };
  };
  timestamp: Date;
  createdAt?: Date;
}

export interface SystemStatus {
  connected: boolean;
  lastUpdate?: Date;
}

export interface AnalysisStatus {
  isRunning: boolean;
  processedSignals: number;
  successfulSignals: number;
  successRate: number;
}
