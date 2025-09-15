import { useState } from "react";
import { Play, Download, BarChart3, TrendingUp, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Symbol, PriceData } from "@/lib/types";

interface TradingChartProps {
  selectedSymbol: Symbol | null;
  timeframe: string;
  onTimeframeChange: (timeframe: string) => void;
}

export default function TradingChart({ 
  selectedSymbol, 
  timeframe, 
  onTimeframeChange 
}: TradingChartProps) {
  const [indicators, setIndicators] = useState({
    rsi: true,
    macd: true,
    sma: true,
    bollinger: false,
  });

  const { toast } = useToast();

  const timeframes = [
    { key: "1m", label: "1m" },
    { key: "5m", label: "5m" },
    { key: "15m", label: "15m" },
    { key: "1h", label: "1h" },
    { key: "1d", label: "1D" },
  ];

  const { data: priceData = [] } = useQuery<PriceData[]>({
    queryKey: ["/api/historical", selectedSymbol?.id, { timeframe }],
    enabled: !!selectedSymbol,
  });

  const startAnalysisMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/analysis/start");
    },
    onSuccess: () => {
      toast({
        title: "Analysis Started",
        description: "Automated trading analysis has been started.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/analysis/status"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Start Analysis",
        description: (error as Error).message,
        variant: "destructive",
      });
    },
  });

  const exportDataMutation = useMutation({
    mutationFn: async () => {
      // In a real implementation, this would export data to CSV/Excel
      const dataToExport = {
        symbol: selectedSymbol?.symbol,
        timeframe,
        priceData,
        timestamp: new Date().toISOString(),
      };
      
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
        type: "application/json",
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedSymbol?.symbol}_${timeframe}_data.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "Data Exported",
        description: "Trading data has been exported successfully.",
      });
    },
  });

  const handleIndicatorToggle = (indicator: keyof typeof indicators) => {
    setIndicators(prev => ({
      ...prev,
      [indicator]: !prev[indicator]
    }));
  };

  // Calculate OHLC data for display
  const getOHLCData = () => {
    if (priceData.length === 0) {
      return {
        open: "0.00",
        high: "0.00",
        low: "0.00",
        close: "0.00",
        volume: "0"
      };
    }

    const latest = priceData[priceData.length - 1];
    return {
      open: parseFloat(latest.open || "0").toFixed(2),
      high: parseFloat(latest.high || "0").toFixed(2),
      low: parseFloat(latest.low || "0").toFixed(2),
      close: parseFloat(latest.close || "0").toFixed(2),
      volume: latest.volume ? (latest.volume / 1000).toFixed(1) + "K" : "0"
    };
  };

  const ohlcData = getOHLCData();

  return (
    <>
      {/* Chart Controls */}
      <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {/* Timeframe Selector */}
          <div className="flex items-center space-x-1 bg-muted rounded-lg p-1">
            {timeframes.map((tf) => (
              <Button
                key={tf.key}
                variant={timeframe === tf.key ? "default" : "ghost"}
                size="sm"
                onClick={() => onTimeframeChange(tf.key)}
                data-testid={`button-timeframe-${tf.key}`}
              >
                {tf.label}
              </Button>
            ))}
          </div>
          
          {/* Chart Type Selector */}
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" title="Candlestick">
              <BarChart3 className="w-4 h-4 text-primary" />
            </Button>
            <Button variant="ghost" size="sm" title="Line Chart">
              <TrendingUp className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" title="Area Chart">
              <Activity className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => startAnalysisMutation.mutate()}
            disabled={startAnalysisMutation.isPending || !selectedSymbol}
            data-testid="button-start-analysis"
          >
            <Play className="w-4 h-4 mr-2" />
            Start Analysis
          </Button>
          <Button
            variant="outline"
            onClick={() => exportDataMutation.mutate()}
            disabled={exportDataMutation.isPending || !selectedSymbol}
            data-testid="button-export-data"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Trading Chart */}
      <div className="flex-1 bg-gradient-to-br from-slate-800 to-slate-900 relative">
        {/* Chart Placeholder */}
        <div className="w-full h-full flex items-center justify-center text-white">
          <div className="text-center">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg opacity-75">Interactive Trading Chart</p>
            <p className="text-sm opacity-50">
              {selectedSymbol 
                ? `${selectedSymbol.symbol} - ${timeframe} timeframe`
                : "Select a symbol to view chart"
              }
            </p>
            {priceData.length > 0 && (
              <p className="text-xs opacity-50 mt-2">
                {priceData.length} data points loaded
              </p>
            )}
          </div>
        </div>
        
        {/* Chart Overlay Controls */}
        <div className="absolute top-4 left-4 bg-card bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="text-xs text-muted-foreground mb-2">Indicators</div>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="rsi"
                checked={indicators.rsi}
                onCheckedChange={() => handleIndicatorToggle("rsi")}
                data-testid="checkbox-rsi"
              />
              <label htmlFor="rsi" className="text-sm">RSI</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="macd"
                checked={indicators.macd}
                onCheckedChange={() => handleIndicatorToggle("macd")}
                data-testid="checkbox-macd"
              />
              <label htmlFor="macd" className="text-sm">MACD</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="sma"
                checked={indicators.sma}
                onCheckedChange={() => handleIndicatorToggle("sma")}
                data-testid="checkbox-sma"
              />
              <label htmlFor="sma" className="text-sm">SMA (20)</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="bollinger"
                checked={indicators.bollinger}
                onCheckedChange={() => handleIndicatorToggle("bollinger")}
                data-testid="checkbox-bollinger"
              />
              <label htmlFor="bollinger" className="text-sm">Bollinger Bands</label>
            </div>
          </div>
        </div>
        
        {/* Price Info Overlay */}
        <div className="absolute top-4 right-4 bg-card bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="text-xs text-muted-foreground mb-2">Price Data</div>
          <div className="space-y-1 text-sm font-mono">
            <div className="flex justify-between space-x-4">
              <span>O:</span>
              <span data-testid="text-ohlc-open">{ohlcData.open}</span>
            </div>
            <div className="flex justify-between space-x-4">
              <span>H:</span>
              <span data-testid="text-ohlc-high">{ohlcData.high}</span>
            </div>
            <div className="flex justify-between space-x-4">
              <span>L:</span>
              <span data-testid="text-ohlc-low">{ohlcData.low}</span>
            </div>
            <div className="flex justify-between space-x-4">
              <span>C:</span>
              <span 
                className="text-success" 
                data-testid="text-ohlc-close"
              >
                {ohlcData.close}
              </span>
            </div>
            <div className="flex justify-between space-x-4">
              <span>V:</span>
              <span data-testid="text-ohlc-volume">{ohlcData.volume}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
