import { TrendingUp, Target, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import type { Symbol, StockQuote, TradingSignal, TechnicalIndicator } from "@/lib/types";

interface SidebarProps {
  selectedSymbol: Symbol | null;
  currentQuote: StockQuote | null;
  timeframe: string;
}

export default function Sidebar({ selectedSymbol, currentQuote, timeframe }: SidebarProps) {
  const { data: indicators } = useQuery<TechnicalIndicator>({
    queryKey: ["/api/indicators", selectedSymbol?.id, { timeframe }],
    enabled: !!selectedSymbol,
  });

  const { data: signals = [] } = useQuery<TradingSignal[]>({
    queryKey: ["/api/signals", selectedSymbol?.id],
    enabled: !!selectedSymbol,
  });

  const formatPrice = (price: number | string | null) => {
    if (!price) return "0.00";
    return typeof price === "string" ? parseFloat(price).toFixed(2) : price.toFixed(2);
  };

  const formatChange = (change: number, changePercent: number) => {
    const sign = change >= 0 ? "+" : "";
    return `${sign}${change.toFixed(2)} (${sign}${changePercent.toFixed(2)}%)`;
  };

  const getSignalColor = (signalType: string) => {
    switch (signalType) {
      case "BUY": return "bg-success text-success-foreground";
      case "SELL": return "bg-destructive text-destructive-foreground";
      case "HOLD": return "bg-warning text-warning-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTrendColor = (value: string) => {
    switch (value) {
      case "BULLISH": return "bg-success text-success-foreground";
      case "BEARISH": return "bg-destructive text-destructive-foreground";
      case "ABOVE": return "bg-success text-success-foreground";
      case "BELOW": return "bg-destructive text-destructive-foreground";
      default: return "bg-warning text-warning-foreground";
    }
  };

  return (
    <aside className="w-80 bg-card border-r border-border flex flex-col">
      {/* Symbol Info Panel */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <span 
            className="font-mono text-lg font-bold" 
            data-testid="text-selected-symbol"
          >
            {selectedSymbol?.symbol || "No Symbol"}
          </span>
          <span className="text-xs text-muted-foreground">
            {selectedSymbol?.exchange}
          </span>
        </div>
        
        {currentQuote && (
          <>
            <div className="flex items-center space-x-4">
              <span 
                className="font-mono text-2xl font-bold text-success" 
                data-testid="text-current-price"
              >
                {formatPrice(currentQuote.ltp)}
              </span>
              <span 
                className={`text-sm font-mono ${
                  currentQuote.change >= 0 ? "text-success" : "text-destructive"
                }`}
                data-testid="text-price-change"
              >
                {formatChange(currentQuote.change, currentQuote.changePercent)}
              </span>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Last updated: <span data-testid="text-last-update">
                {new Date(currentQuote.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Technical Indicators Panel */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold mb-3 flex items-center">
          <TrendingUp className="w-4 h-4 mr-2 text-primary" />
          Technical Indicators
        </h3>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">RSI (14)</span>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-sm" data-testid="text-rsi">
                {indicators?.rsi ? parseFloat(indicators.rsi).toFixed(2) : "0.00"}
              </span>
              <Badge 
                className={getTrendColor(
                  !indicators?.rsi ? "NEUTRAL" :
                  parseFloat(indicators.rsi) > 70 ? "OVERBOUGHT" : 
                  parseFloat(indicators.rsi) < 30 ? "OVERSOLD" : "NEUTRAL"
                )}
              >
                {!indicators?.rsi ? "NEUTRAL" :
                 parseFloat(indicators.rsi) > 70 ? "OVERBOUGHT" : 
                 parseFloat(indicators.rsi) < 30 ? "OVERSOLD" : "NEUTRAL"}
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm">MACD</span>
            <div className="flex items-center space-x-2">
              <span 
                className={`font-mono text-sm ${
                  indicators?.macd && parseFloat(indicators.macd) > 0 ? "text-success" : "text-destructive"
                }`}
                data-testid="text-macd"
              >
                {indicators?.macd ? (parseFloat(indicators.macd) > 0 ? "+" : "") + parseFloat(indicators.macd).toFixed(2) : "0.00"}
              </span>
              <Badge className={getTrendColor(
                !indicators?.macd ? "NEUTRAL" :
                parseFloat(indicators.macd) > parseFloat(indicators.macdSignal || "0") ? "BULLISH" : "BEARISH"
              )}>
                {!indicators?.macd ? "NEUTRAL" :
                 parseFloat(indicators.macd) > parseFloat(indicators.macdSignal || "0") ? "BULLISH" : "BEARISH"}
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm">SMA (20)</span>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-sm" data-testid="text-sma20">
                {indicators?.sma20 ? parseFloat(indicators.sma20).toFixed(2) : "0.00"}
              </span>
              <Badge className={getTrendColor(
                !indicators?.sma20 || !currentQuote ? "NEUTRAL" :
                currentQuote.ltp > parseFloat(indicators.sma20) ? "ABOVE" : "BELOW"
              )}>
                {!indicators?.sma20 || !currentQuote ? "NEUTRAL" :
                 currentQuote.ltp > parseFloat(indicators.sma20) ? "ABOVE" : "BELOW"}
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm">EMA (50)</span>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-sm" data-testid="text-ema50">
                {indicators?.ema50 ? parseFloat(indicators.ema50).toFixed(2) : "0.00"}
              </span>
              <Badge className={getTrendColor(
                !indicators?.ema50 || !currentQuote ? "NEUTRAL" :
                currentQuote.ltp > parseFloat(indicators.ema50) ? "ABOVE" : "BELOW"
              )}>
                {!indicators?.ema50 || !currentQuote ? "NEUTRAL" :
                 currentQuote.ltp > parseFloat(indicators.ema50) ? "ABOVE" : "BELOW"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Trading Signals Panel */}
      <div className="p-4 flex-1 overflow-auto">
        <h3 className="font-semibold mb-3 flex items-center">
          <Target className="w-4 h-4 mr-2 text-primary" />
          Trading Signals
        </h3>
        
        <div className="space-y-3">
          {signals.length > 0 ? (
            signals.slice(0, 5).map((signal) => (
              <div 
                key={signal.id} 
                className="bg-accent rounded-lg p-3 border-l-4 border-l-primary"
                data-testid={`signal-${signal.signalType}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Badge className={getSignalColor(signal.signalType)}>
                    {signal.signalType} Signal
                  </Badge>
                  <span className="text-xs text-muted-foreground flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {signal.timestamp ? new Date(signal.timestamp).toLocaleTimeString() : ""}
                  </span>
                </div>
                
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Entry:</span>
                    <span className="font-mono">
                      {formatPrice(signal.entryPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Target:</span>
                    <span className="font-mono text-success">
                      {formatPrice(signal.targetPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Stop Loss:</span>
                    <span className="font-mono text-destructive">
                      {formatPrice(signal.stopLoss)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Confidence:</span>
                    <span className="font-mono">
                      {signal.confidence ? parseFloat(signal.confidence).toFixed(0) : "0"}%
                    </span>
                  </div>
                </div>
                
                {signal.reason && (
                  <div className="text-xs text-muted-foreground mt-2 border-t border-border pt-2">
                    {signal.reason}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No trading signals available</p>
              <p className="text-xs">Start analysis to generate signals</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
