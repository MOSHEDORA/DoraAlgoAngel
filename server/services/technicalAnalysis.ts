import { PriceData } from "@shared/schema";

export interface TechnicalAnalysisResult {
  rsi: number;
  macd: {
    value: number;
    signal: number;
    histogram: number;
  };
  sma20: number;
  ema50: number;
  trend: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  signals: {
    rsi: 'OVERSOLD' | 'OVERBOUGHT' | 'NEUTRAL';
    macd: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    sma: 'ABOVE' | 'BELOW' | 'NEUTRAL';
    ema: 'ABOVE' | 'BELOW' | 'NEUTRAL';
  };
}

export class TechnicalAnalysisService {
  
  /**
   * Calculate RSI (Relative Strength Index)
   */
  calculateRSI(prices: number[], period = 14): number {
    if (prices.length < period + 1) return 50; // Default neutral value

    const gains: number[] = [];
    const losses: number[] = [];

    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }

    const avgGain = gains.slice(-period).reduce((sum, gain) => sum + gain, 0) / period;
    const avgLoss = losses.slice(-period).reduce((sum, loss) => sum + loss, 0) / period;

    if (avgLoss === 0) return 100;
    
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  /**
   * Calculate MACD (Moving Average Convergence Divergence)
   */
  calculateMACD(prices: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
    const emaFast = this.calculateEMA(prices, fastPeriod);
    const emaSlow = this.calculateEMA(prices, slowPeriod);
    
    const macdLine = emaFast[emaFast.length - 1] - emaSlow[emaSlow.length - 1];
    
    // For signal line, we would need historical MACD values
    // Simplified calculation for demo
    const signalLine = macdLine * 0.9; // Simplified
    const histogram = macdLine - signalLine;

    return {
      value: macdLine,
      signal: signalLine,
      histogram: histogram
    };
  }

  /**
   * Calculate Simple Moving Average
   */
  calculateSMA(prices: number[], period: number): number {
    if (prices.length < period) return prices[prices.length - 1] || 0;
    
    const recentPrices = prices.slice(-period);
    return recentPrices.reduce((sum, price) => sum + price, 0) / period;
  }

  /**
   * Calculate Exponential Moving Average
   */
  calculateEMA(prices: number[], period: number): number[] {
    if (prices.length === 0) return [];
    
    const multiplier = 2 / (period + 1);
    const emaArray: number[] = [prices[0]];

    for (let i = 1; i < prices.length; i++) {
      const ema = (prices[i] * multiplier) + (emaArray[i - 1] * (1 - multiplier));
      emaArray.push(ema);
    }

    return emaArray;
  }

  /**
   * Perform comprehensive technical analysis
   */
  performAnalysis(priceData: PriceData[]): TechnicalAnalysisResult {
    if (priceData.length === 0) {
      return this.getDefaultAnalysis();
    }

    const closePrices = priceData.map(data => parseFloat(data.close || '0'));
    const currentPrice = closePrices[closePrices.length - 1];

    // Calculate indicators
    const rsi = this.calculateRSI(closePrices);
    const macd = this.calculateMACD(closePrices);
    const sma20 = this.calculateSMA(closePrices, 20);
    const ema50Array = this.calculateEMA(closePrices, 50);
    const ema50 = ema50Array[ema50Array.length - 1] || currentPrice;

    // Determine signals
    const signals = {
      rsi: rsi > 70 ? 'OVERBOUGHT' as const : rsi < 30 ? 'OVERSOLD' as const : 'NEUTRAL' as const,
      macd: macd.value > macd.signal ? 'BULLISH' as const : macd.value < macd.signal ? 'BEARISH' as const : 'NEUTRAL' as const,
      sma: currentPrice > sma20 ? 'ABOVE' as const : currentPrice < sma20 ? 'BELOW' as const : 'NEUTRAL' as const,
      ema: currentPrice > ema50 ? 'ABOVE' as const : currentPrice < ema50 ? 'BELOW' as const : 'NEUTRAL' as const
    };

    // Determine overall trend
    let bullishSignals = 0;
    let bearishSignals = 0;

    if (signals.macd === 'BULLISH') bullishSignals++;
    if (signals.macd === 'BEARISH') bearishSignals++;
    if (signals.sma === 'ABOVE') bullishSignals++;
    if (signals.sma === 'BELOW') bearishSignals++;
    if (signals.ema === 'ABOVE') bullishSignals++;
    if (signals.ema === 'BELOW') bearishSignals++;

    const trend = bullishSignals > bearishSignals ? 'BULLISH' : 
                  bearishSignals > bullishSignals ? 'BEARISH' : 'NEUTRAL';

    return {
      rsi,
      macd,
      sma20,
      ema50,
      trend,
      signals
    };
  }

  /**
   * Generate trading recommendation based on analysis
   */
  generateTradingSignal(analysis: TechnicalAnalysisResult, currentPrice: number): {
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    entryPrice: number;
    targetPrice: number;
    stopLoss: number;
    reason: string;
  } {
    let bullishScore = 0;
    let bearishScore = 0;
    const reasons: string[] = [];

    // RSI analysis
    if (analysis.signals.rsi === 'OVERSOLD') {
      bullishScore += 2;
      reasons.push('RSI oversold');
    } else if (analysis.signals.rsi === 'OVERBOUGHT') {
      bearishScore += 2;
      reasons.push('RSI overbought');
    }

    // MACD analysis
    if (analysis.signals.macd === 'BULLISH') {
      bullishScore += 3;
      reasons.push('MACD bullish crossover');
    } else if (analysis.signals.macd === 'BEARISH') {
      bearishScore += 3;
      reasons.push('MACD bearish crossover');
    }

    // Moving average analysis
    if (analysis.signals.sma === 'ABOVE' && analysis.signals.ema === 'ABOVE') {
      bullishScore += 2;
      reasons.push('Price above key moving averages');
    } else if (analysis.signals.sma === 'BELOW' && analysis.signals.ema === 'BELOW') {
      bearishScore += 2;
      reasons.push('Price below key moving averages');
    }

    // Determine signal
    const totalScore = bullishScore + bearishScore;
    const confidence = Math.min(totalScore * 10, 95); // Cap at 95%

    let signal: 'BUY' | 'SELL' | 'HOLD';
    let targetPrice: number;
    let stopLoss: number;

    if (bullishScore > bearishScore && bullishScore >= 3) {
      signal = 'BUY';
      targetPrice = currentPrice * 1.02; // 2% target
      stopLoss = currentPrice * 0.985; // 1.5% stop loss
    } else if (bearishScore > bullishScore && bearishScore >= 3) {
      signal = 'SELL';
      targetPrice = currentPrice * 0.98; // 2% target
      stopLoss = currentPrice * 1.015; // 1.5% stop loss
    } else {
      signal = 'HOLD';
      targetPrice = currentPrice;
      stopLoss = currentPrice * 0.95; // 5% stop loss for hold
      reasons.push('Mixed signals, sideways movement expected');
    }

    return {
      signal,
      confidence,
      entryPrice: currentPrice,
      targetPrice,
      stopLoss,
      reason: reasons.join(', ') || 'Technical analysis complete'
    };
  }

  private getDefaultAnalysis(): TechnicalAnalysisResult {
    return {
      rsi: 50,
      macd: { value: 0, signal: 0, histogram: 0 },
      sma20: 0,
      ema50: 0,
      trend: 'NEUTRAL',
      signals: {
        rsi: 'NEUTRAL',
        macd: 'NEUTRAL',
        sma: 'NEUTRAL',
        ema: 'NEUTRAL'
      }
    };
  }
}

export const technicalAnalysisService = new TechnicalAnalysisService();
