import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StopCircle } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Symbol, AnalysisResult } from "@/lib/types";

interface DataTablesProps {
  selectedSymbol: Symbol | null;
  connectionStatus: { connected: boolean };
  isAnalysisRunning: boolean;
}

export default function DataTables({ 
  selectedSymbol, 
  connectionStatus,
  isAnalysisRunning 
}: DataTablesProps) {
  const { toast } = useToast();

  const { data: analysisResults = [] } = useQuery<AnalysisResult[]>({
    queryKey: ["/api/analysis", selectedSymbol?.id],
    enabled: !!selectedSymbol,
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const { data: analysisStatus } = useQuery({
    queryKey: ["/api/analysis/status"],
    refetchInterval: 2000, // Check status every 2 seconds
  });

  const stopAnalysisMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/analysis/stop");
    },
    onSuccess: () => {
      toast({
        title: "Analysis Stopped",
        description: "Automated trading analysis has been stopped.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/analysis/status"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Stop Analysis",
        description: (error as Error).message,
        variant: "destructive",
      });
    },
  });

  const getTrendBadgeColor = (trend: string) => {
    switch (trend) {
      case "BULLISH": return "bg-success text-success-foreground";
      case "BEARISH": return "bg-destructive text-destructive-foreground";
      default: return "bg-warning text-warning-foreground";
    }
  };

  const getSignalBadgeColor = (signal: string) => {
    switch (signal) {
      case "BUY": return "bg-success text-success-foreground";
      case "SELL": return "bg-destructive text-destructive-foreground";
      default: return "bg-warning text-warning-foreground";
    }
  };

  const formatValue = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return "0.00";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? "0.00" : num.toFixed(2);
  };

  return (
    <div className="h-64 bg-card border-t border-border">
      <div className="flex h-full">
        {/* Analysis Results Table */}
        <div className="flex-1 border-r border-border">
          <div className="bg-muted px-4 py-2 border-b border-border">
            <h4 className="font-semibold text-sm">Multi-Timeframe Analysis</h4>
          </div>
          <div className="overflow-auto h-full">
            <table className="w-full text-sm">
              <thead className="bg-muted sticky top-0">
                <tr>
                  <th className="text-left p-3 font-medium">Timeframe</th>
                  <th className="text-left p-3 font-medium">Trend</th>
                  <th className="text-left p-3 font-medium">RSI</th>
                  <th className="text-left p-3 font-medium">MACD</th>
                  <th className="text-left p-3 font-medium">Signal</th>
                  <th className="text-left p-3 font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {analysisResults.length > 0 ? (
                  analysisResults.map((result, index) => (
                    <tr 
                      key={result.id || index} 
                      className="border-b border-border hover:bg-accent/50 transition-colors"
                      data-testid={`row-analysis-${result.timeframe}`}
                    >
                      <td className="p-3 font-mono">{result.timeframe}</td>
                      <td className="p-3">
                        <Badge className={getTrendBadgeColor(result.trend)}>
                          {result.trend}
                        </Badge>
                      </td>
                      <td className="p-3 font-mono">
                        {result.analysisData?.rsi ? formatValue(result.analysisData.rsi) : "0.00"}
                      </td>
                      <td className="p-3 font-mono">
                        <span className={
                          result.analysisData?.macd?.value && result.analysisData.macd.value > 0 
                            ? "text-success" 
                            : "text-destructive"
                        }>
                          {result.analysisData?.macd?.value 
                            ? (result.analysisData.macd.value > 0 ? "+" : "") + formatValue(result.analysisData.macd.value)
                            : "0.00"
                          }
                        </span>
                      </td>
                      <td className="p-3">
                        <Badge className={getSignalBadgeColor(result.signal)}>
                          {result.signal}
                        </Badge>
                      </td>
                      <td className="p-3 font-mono">
                        {formatValue(result.confidence)}%
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      {selectedSymbol 
                        ? "No analysis data available. Start analysis to generate results."
                        : "Select a symbol to view analysis results."
                      }
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* System Status Panel */}
        <div className="w-80">
          <div className="bg-muted px-4 py-2 border-b border-border">
            <h4 className="font-semibold text-sm">System Status</h4>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Angel Broking API</span>
              <div className="flex items-center">
                <div 
                  className={`w-2 h-2 rounded-full mr-2 ${
                    connectionStatus.connected ? "bg-success" : "bg-destructive"
                  }`}
                />
                <span 
                  className={`text-xs ${
                    connectionStatus.connected ? "text-success" : "text-destructive"
                  }`}
                  data-testid="status-angel-broking"
                >
                  {connectionStatus.connected ? "Connected" : "Disconnected"}
                </span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Data Feed</span>
              <div className="flex items-center">
                <div 
                  className={`w-2 h-2 rounded-full mr-2 ${
                    connectionStatus.connected ? "bg-success animate-pulse" : "bg-destructive"
                  }`}
                />
                <span 
                  className={`text-xs ${
                    connectionStatus.connected ? "text-success" : "text-destructive"
                  }`}
                  data-testid="status-data-feed"
                >
                  {connectionStatus.connected ? "Live" : "Offline"}
                </span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Analysis Engine</span>
              <div className="flex items-center">
                <div 
                  className={`w-2 h-2 rounded-full mr-2 ${
                    analysisStatus?.isRunning ? "bg-success" : "bg-muted-foreground"
                  }`}
                />
                <span 
                  className={`text-xs ${
                    analysisStatus?.isRunning ? "text-success" : "text-muted-foreground"
                  }`}
                  data-testid="status-analysis-engine"
                >
                  {analysisStatus?.isRunning ? "Running" : "Stopped"}
                </span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Last Update</span>
              <span 
                className="text-xs font-mono" 
                data-testid="text-last-update"
              >
                {new Date().toLocaleTimeString()}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Processed Signals</span>
              <span 
                className="text-xs font-mono" 
                data-testid="text-processed-signals"
              >
                {analysisStatus?.processedSignals || 0}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Success Rate</span>
              <span 
                className="text-xs font-mono text-success" 
                data-testid="text-success-rate"
              >
                {analysisStatus?.successRate ? analysisStatus.successRate.toFixed(1) : "0.0"}%
              </span>
            </div>
            
            <Button
              variant="destructive"
              className="w-full mt-4"
              onClick={() => stopAnalysisMutation.mutate()}
              disabled={!analysisStatus?.isRunning || stopAnalysisMutation.isPending}
              data-testid="button-stop-analysis"
            >
              <StopCircle className="w-4 h-4 mr-2" />
              Stop Analysis
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
