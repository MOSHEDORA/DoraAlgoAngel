import { 
  users, 
  symbols, 
  priceData, 
  technicalIndicators, 
  tradingSignals, 
  analysisResults,
  type User, 
  type InsertUser,
  type Symbol,
  type InsertSymbol,
  type PriceData,
  type InsertPriceData,
  type TechnicalIndicator,
  type InsertTechnicalIndicator,
  type TradingSignal,
  type InsertTradingSignal,
  type AnalysisResult,
  type InsertAnalysisResult
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserCredentials(id: string, credentials: any): Promise<User>;

  // Symbol operations
  getSymbol(id: string): Promise<Symbol | undefined>;
  getSymbolByName(symbol: string): Promise<Symbol | undefined>;
  searchSymbols(query: string): Promise<Symbol[]>;
  createSymbol(symbol: InsertSymbol): Promise<Symbol>;
  getActiveSymbols(): Promise<Symbol[]>;

  // Price data operations
  getLatestPriceData(symbolId: string, timeframe: string): Promise<PriceData | undefined>;
  getPriceDataRange(symbolId: string, timeframe: string, from: Date, to: Date): Promise<PriceData[]>;
  createPriceData(data: InsertPriceData): Promise<PriceData>;
  createBulkPriceData(data: InsertPriceData[]): Promise<PriceData[]>;

  // Technical indicators operations
  getLatestTechnicalIndicators(symbolId: string, timeframe: string): Promise<TechnicalIndicator | undefined>;
  createTechnicalIndicators(indicators: InsertTechnicalIndicator): Promise<TechnicalIndicator>;

  // Trading signals operations
  getActiveSignals(symbolId: string): Promise<TradingSignal[]>;
  createTradingSignal(signal: InsertTradingSignal): Promise<TradingSignal>;
  getSignalHistory(symbolId: string, limit?: number): Promise<TradingSignal[]>;

  // Analysis results operations
  getLatestAnalysisResults(symbolId: string): Promise<AnalysisResult[]>;
  createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult>;
  getAnalysisHistory(symbolId: string, timeframes: string[]): Promise<AnalysisResult[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private symbols: Map<string, Symbol>;
  private priceData: Map<string, PriceData>;
  private technicalIndicators: Map<string, TechnicalIndicator>;
  private tradingSignals: Map<string, TradingSignal>;
  private analysisResults: Map<string, AnalysisResult>;

  constructor() {
    this.users = new Map();
    this.symbols = new Map();
    this.priceData = new Map();
    this.technicalIndicators = new Map();
    this.tradingSignals = new Map();
    this.analysisResults = new Map();

    // Initialize with some sample symbols
    this.initializeSampleData();
  }

  private initializeSampleData() {
    const sampleSymbols = [
      { symbol: "RELIANCE", exchange: "NSE", instrumentName: "Reliance Industries Ltd", lotSize: 250 },
      { symbol: "TCS", exchange: "NSE", instrumentName: "Tata Consultancy Services", lotSize: 25 },
      { symbol: "INFY", exchange: "NSE", instrumentName: "Infosys Limited", lotSize: 75 },
      { symbol: "HDFCBANK", exchange: "NSE", instrumentName: "HDFC Bank Limited", lotSize: 125 },
      { symbol: "ICICIBANK", exchange: "NSE", instrumentName: "ICICI Bank Limited", lotSize: 175 },
    ];

    sampleSymbols.forEach(symbolData => {
      const id = randomUUID();
      const symbol: Symbol = {
        id,
        ...symbolData,
        isActive: true,
        createdAt: new Date(),
      };
      this.symbols.set(id, symbol);
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      angelBrokingCredentials: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserCredentials(id: string, credentials: any): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    
    const updatedUser = {
      ...user,
      angelBrokingCredentials: credentials,
      updatedAt: new Date(),
    };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Symbol operations
  async getSymbol(id: string): Promise<Symbol | undefined> {
    return this.symbols.get(id);
  }

  async getSymbolByName(symbol: string): Promise<Symbol | undefined> {
    return Array.from(this.symbols.values()).find(s => s.symbol === symbol);
  }

  async searchSymbols(query: string): Promise<Symbol[]> {
    const searchTerm = query.toLowerCase();
    return Array.from(this.symbols.values()).filter(symbol =>
      symbol.symbol.toLowerCase().includes(searchTerm) ||
      symbol.instrumentName?.toLowerCase().includes(searchTerm)
    );
  }

  async createSymbol(symbolData: InsertSymbol): Promise<Symbol> {
    const id = randomUUID();
    const symbol: Symbol = {
      ...symbolData,
      id,
      instrumentName: symbolData.instrumentName ?? null,
      lotSize: symbolData.lotSize ?? null,
      isActive: symbolData.isActive ?? true,
      createdAt: new Date(),
    };
    this.symbols.set(id, symbol);
    return symbol;
  }

  async getActiveSymbols(): Promise<Symbol[]> {
    return Array.from(this.symbols.values()).filter(symbol => symbol.isActive);
  }

  // Price data operations
  async getLatestPriceData(symbolId: string, timeframe: string): Promise<PriceData | undefined> {
    const dataArray = Array.from(this.priceData.values())
      .filter(data => data.symbolId === symbolId && data.timeframe === timeframe)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return dataArray[0];
  }

  async getPriceDataRange(symbolId: string, timeframe: string, from: Date, to: Date): Promise<PriceData[]> {
    return Array.from(this.priceData.values())
      .filter(data => 
        data.symbolId === symbolId && 
        data.timeframe === timeframe &&
        new Date(data.timestamp) >= from &&
        new Date(data.timestamp) <= to
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  async createPriceData(data: InsertPriceData): Promise<PriceData> {
    const id = randomUUID();
    const priceDataEntry: PriceData = {
      ...data,
      id,
      symbolId: data.symbolId ?? null,
      open: data.open ?? null,
      high: data.high ?? null,
      low: data.low ?? null,
      close: data.close ?? null,
      volume: data.volume ?? null,
      createdAt: new Date(),
    };
    this.priceData.set(id, priceDataEntry);
    return priceDataEntry;
  }

  async createBulkPriceData(dataArray: InsertPriceData[]): Promise<PriceData[]> {
    const results: PriceData[] = [];
    for (const data of dataArray) {
      const result = await this.createPriceData(data);
      results.push(result);
    }
    return results;
  }

  // Technical indicators operations
  async getLatestTechnicalIndicators(symbolId: string, timeframe: string): Promise<TechnicalIndicator | undefined> {
    const indicators = Array.from(this.technicalIndicators.values())
      .filter(indicator => indicator.symbolId === symbolId && indicator.timeframe === timeframe)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return indicators[0];
  }

  async createTechnicalIndicators(indicators: InsertTechnicalIndicator): Promise<TechnicalIndicator> {
    const id = randomUUID();
    const technicalIndicator: TechnicalIndicator = {
      ...indicators,
      id,
      symbolId: indicators.symbolId ?? null,
      rsi: indicators.rsi ?? null,
      macd: indicators.macd ?? null,
      macdSignal: indicators.macdSignal ?? null,
      macdHistogram: indicators.macdHistogram ?? null,
      sma20: indicators.sma20 ?? null,
      ema50: indicators.ema50 ?? null,
      createdAt: new Date(),
    };
    this.technicalIndicators.set(id, technicalIndicator);
    return technicalIndicator;
  }

  // Trading signals operations
  async getActiveSignals(symbolId: string): Promise<TradingSignal[]> {
    return Array.from(this.tradingSignals.values())
      .filter(signal => signal.symbolId === symbolId && signal.isActive)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  async createTradingSignal(signal: InsertTradingSignal): Promise<TradingSignal> {
    const id = randomUUID();
    const tradingSignal: TradingSignal = {
      ...signal,
      id,
      symbolId: signal.symbolId ?? null,
      entryPrice: signal.entryPrice ?? null,
      targetPrice: signal.targetPrice ?? null,
      stopLoss: signal.stopLoss ?? null,
      confidence: signal.confidence ?? null,
      reason: signal.reason ?? null,
      isActive: signal.isActive ?? true,
      createdAt: new Date(),
    };
    this.tradingSignals.set(id, tradingSignal);
    return tradingSignal;
  }

  async getSignalHistory(symbolId: string, limit = 50): Promise<TradingSignal[]> {
    return Array.from(this.tradingSignals.values())
      .filter(signal => signal.symbolId === symbolId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  // Analysis results operations
  async getLatestAnalysisResults(symbolId: string): Promise<AnalysisResult[]> {
    const timeframes = ['1m', '5m', '15m'];
    const results: AnalysisResult[] = [];
    
    for (const timeframe of timeframes) {
      const analysis = Array.from(this.analysisResults.values())
        .filter(result => result.symbolId === symbolId && result.timeframe === timeframe)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      
      if (analysis) {
        results.push(analysis);
      }
    }
    
    return results;
  }

  async createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult> {
    const id = randomUUID();
    const analysisResult: AnalysisResult = {
      ...result,
      id,
      symbolId: result.symbolId ?? null,
      confidence: result.confidence ?? null,
      analysisData: result.analysisData ?? null,
      createdAt: new Date(),
    };
    this.analysisResults.set(id, analysisResult);
    return analysisResult;
  }

  async getAnalysisHistory(symbolId: string, timeframes: string[]): Promise<AnalysisResult[]> {
    return Array.from(this.analysisResults.values())
      .filter(result => result.symbolId === symbolId && timeframes.includes(result.timeframe))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
}

export const storage = new MemStorage();
