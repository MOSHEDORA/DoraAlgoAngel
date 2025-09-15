import { storage } from "../storage";
import { technicalAnalysisService, TechnicalAnalysisService } from "./technicalAnalysis";
import { angelBrokingService } from "./angelBroking";
import { InsertTradingSignal, InsertTechnicalIndicator, InsertAnalysisResult } from "@shared/schema";

export class SignalGeneratorService {
  private isRunning = false;
  private intervalId?: NodeJS.Timeout;
  private processedSignals = 0;
  private successfulSignals = 0;

  async startAnalysis(): Promise<void> {
    if (this.isRunning) {
      throw new Error("Analysis is already running");
    }

    if (!angelBrokingService.isConnectionActive()) {
      throw new Error("Angel Broking connection not active");
    }

    this.isRunning = true;
    console.log("Starting automated trading analysis...");

    // Run analysis immediately
    await this.runAnalysisCycle();

    // Set up periodic analysis (every minute)
    this.intervalId = setInterval(async () => {
      try {
        await this.runAnalysisCycle();
      } catch (error) {
        console.error("Error in analysis cycle:", error);
      }
    }, 60000); // 1 minute
  }

  async stopAnalysis(): Promise<void> {
    if (!this.isRunning) {
      throw new Error("Analysis is not running");
    }

    this.isRunning = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }

    console.log("Stopped automated trading analysis");
  }

  private async runAnalysisCycle(): Promise<void> {
    try {
      const activeSymbols = await storage.getActiveSymbols();
      const timeframes = ['1m', '5m', '15m'];

      for (const symbol of activeSymbols) {
        for (const timeframe of timeframes) {
          await this.analyzeSymbolTimeframe(symbol.id, symbol.symbol, timeframe);
          // Small delay to avoid overwhelming the API
          await this.delay(100);
        }
      }

      console.log(`Analysis cycle completed. Processed ${this.processedSignals} signals, ${this.successfulSignals} successful.`);
    } catch (error) {
      console.error("Error in analysis cycle:", error);
    }
  }

  private async analyzeSymbolTimeframe(symbolId: string, symbolName: string, timeframe: string): Promise<void> {
    try {
      // Get current quote
      const quote = await angelBrokingService.getQuote(symbolName);
      if (!quote) {
        console.warn(`Failed to get quote for ${symbolName}`);
        return;
      }

      // Get historical data for technical analysis
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - (this.getTimeframeMinutes(timeframe) * 100 * 60 * 1000));
      
      const historicalData = await angelBrokingService.getHistoricalData(
        symbolName,
        timeframe,
        startDate,
        endDate
      );

      if (!historicalData) {
        console.warn(`Failed to get historical data for ${symbolName} ${timeframe}`);
        return;
      }

      // Store price data
      const priceDataEntries = historicalData.data.map(item => ({
        symbolId,
        timeframe,
        open: item.open.toString(),
        high: item.high.toString(),
        low: item.low.toString(),
        close: item.close.toString(),
        volume: item.volume,
        timestamp: item.timestamp
      }));

      await storage.createBulkPriceData(priceDataEntries);

      // Get recent price data for analysis
      const recentPriceData = await storage.getPriceDataRange(
        symbolId,
        timeframe,
        startDate,
        endDate
      );

      // Perform technical analysis
      const analysis = technicalAnalysisService.performAnalysis(recentPriceData);

      // Store technical indicators
      const indicators: InsertTechnicalIndicator = {
        symbolId,
        timeframe,
        rsi: analysis.rsi.toString(),
        macd: analysis.macd.value.toString(),
        macdSignal: analysis.macd.signal.toString(),
        macdHistogram: analysis.macd.histogram.toString(),
        sma20: analysis.sma20.toString(),
        ema50: analysis.ema50.toString(),
        timestamp: new Date()
      };

      await storage.createTechnicalIndicators(indicators);

      // Generate trading signal
      const tradingSignal = technicalAnalysisService.generateTradingSignal(analysis, quote.ltp);

      // Store trading signal
      const signal: InsertTradingSignal = {
        symbolId,
        timeframe,
        signalType: tradingSignal.signal,
        entryPrice: tradingSignal.entryPrice.toString(),
        targetPrice: tradingSignal.targetPrice.toString(),
        stopLoss: tradingSignal.stopLoss.toString(),
        confidence: tradingSignal.confidence.toString(),
        reason: tradingSignal.reason,
        timestamp: new Date()
      };

      await storage.createTradingSignal(signal);

      // Store analysis result
      const analysisResult: InsertAnalysisResult = {
        symbolId,
        timeframe,
        trend: analysis.trend,
        signal: tradingSignal.signal,
        confidence: tradingSignal.confidence.toString(),
        analysisData: {
          rsi: analysis.rsi,
          macd: analysis.macd,
          sma20: analysis.sma20,
          ema50: analysis.ema50,
          signals: analysis.signals,
          quote: {
            ltp: quote.ltp,
            change: quote.change,
            changePercent: quote.changePercent
          }
        },
        timestamp: new Date()
      };

      await storage.createAnalysisResult(analysisResult);

      this.processedSignals++;
      if (tradingSignal.signal !== 'HOLD') {
        this.successfulSignals++;
      }

    } catch (error) {
      console.error(`Error analyzing ${symbolName} ${timeframe}:`, error);
    }
  }

  private getTimeframeMinutes(timeframe: string): number {
    const mapping: { [key: string]: number } = {
      '1m': 1,
      '5m': 5,
      '15m': 15,
      '1h': 60,
      '1d': 1440
    };
    return mapping[timeframe] || 1;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getStatus(): {
    isRunning: boolean;
    processedSignals: number;
    successfulSignals: number;
    successRate: number;
  } {
    return {
      isRunning: this.isRunning,
      processedSignals: this.processedSignals,
      successfulSignals: this.successfulSignals,
      successRate: this.processedSignals > 0 ? (this.successfulSignals / this.processedSignals) * 100 : 0
    };
  }

  resetCounters(): void {
    this.processedSignals = 0;
    this.successfulSignals = 0;
  }
}

export const signalGeneratorService = new SignalGeneratorService();
