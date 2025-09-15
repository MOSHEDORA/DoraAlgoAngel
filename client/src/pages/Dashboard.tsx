import { useState, useEffect } from "react";
import TopNavigation from "@/components/TopNavigation";
import Sidebar from "@/components/Sidebar";
import TradingChart from "@/components/TradingChart";
import DataTables from "@/components/DataTables";
import LoginModal from "@/components/LoginModal";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useQuery } from "@tanstack/react-query";
import type { Symbol, StockQuote } from "@/lib/types";

export default function Dashboard() {
  const [selectedSymbol, setSelectedSymbol] = useState<Symbol | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState("1m");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState({ connected: false });
  const [currentQuote, setCurrentQuote] = useState<StockQuote | null>(null);

  // Check connection status on load
  const { data: authStatus } = useQuery({
    queryKey: ["/api/auth/status"],
    refetchInterval: 5000,
  });

  // Get available symbols
  const { data: symbols = [] } = useQuery<Symbol[]>({
    queryKey: ["/api/symbols"],
  });

  // WebSocket for real-time updates
  const { isConnected, lastMessage } = useWebSocket("/ws");

  // Set default symbol when symbols load
  useEffect(() => {
    if (symbols.length > 0 && !selectedSymbol) {
      setSelectedSymbol(symbols[0]);
    }
  }, [symbols, selectedSymbol]);

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage);
        
        switch (data.type) {
          case 'quote_update':
            if (selectedSymbol && data.data.symbolId === selectedSymbol.id) {
              setCurrentQuote(data.data);
            }
            break;
          case 'system_status':
            setConnectionStatus(data.data.angelBroking);
            break;
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    }
  }, [lastMessage, selectedSymbol]);

  // Show login modal if not connected
  useEffect(() => {
    if (authStatus && !authStatus.connected) {
      setShowLoginModal(true);
    } else {
      setShowLoginModal(false);
    }
  }, [authStatus]);

  const handleSymbolSelect = (symbol: Symbol) => {
    setSelectedSymbol(symbol);
    setCurrentQuote(null); // Reset quote when changing symbols
  };

  const handleTimeframeChange = (timeframe: string) => {
    setSelectedTimeframe(timeframe);
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <TopNavigation 
        onSymbolSelect={handleSymbolSelect}
        connectionStatus={connectionStatus}
        onShowLogin={() => setShowLoginModal(true)}
      />
      
      <div className="flex flex-1 overflow-hidden">
        <Sidebar 
          selectedSymbol={selectedSymbol}
          currentQuote={currentQuote}
          timeframe={selectedTimeframe}
        />
        
        <main className="flex-1 flex flex-col">
          <TradingChart 
            selectedSymbol={selectedSymbol}
            timeframe={selectedTimeframe}
            onTimeframeChange={handleTimeframeChange}
          />
          
          <DataTables 
            selectedSymbol={selectedSymbol}
            connectionStatus={connectionStatus}
            isAnalysisRunning={false}
          />
        </main>
      </div>

      <LoginModal 
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => setShowLoginModal(false)}
      />
    </div>
  );
}
