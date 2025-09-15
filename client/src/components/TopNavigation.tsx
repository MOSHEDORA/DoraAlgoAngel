import { useState } from "react";
import { Search, Settings, User, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import type { Symbol } from "@/lib/types";

interface TopNavigationProps {
  onSymbolSelect: (symbol: Symbol) => void;
  connectionStatus: { connected: boolean; lastUpdate?: Date };
  onShowLogin: () => void;
}

export default function TopNavigation({ 
  onSymbolSelect, 
  connectionStatus, 
  onShowLogin 
}: TopNavigationProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);

  const { data: searchResults = [] } = useQuery<Symbol[]>({
    queryKey: ["/api/symbols/search", { q: searchQuery }],
    enabled: searchQuery.length > 2,
  });

  const handleSearchSelect = (symbol: Symbol) => {
    onSymbolSelect(symbol);
    setSearchQuery("");
    setShowSearchResults(false);
  };

  return (
    <header className="bg-card border-b border-border px-6 py-3 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-bold text-primary flex items-center">
          <Activity className="w-6 h-6 mr-2" />
          TradeBot Pro
        </h1>
        
        <div className="flex items-center space-x-2 text-sm">
          <div className="flex items-center">
            <div 
              className={`w-2 h-2 rounded-full mr-2 ${
                connectionStatus.connected 
                  ? "bg-success animate-pulse" 
                  : "bg-destructive"
              }`}
            />
            <span 
              className={
                connectionStatus.connected 
                  ? "text-success" 
                  : "text-destructive"
              }
              data-testid="connection-status"
            >
              Angel Broking {connectionStatus.connected ? "Connected" : "Disconnected"}
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search symbols..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
            className="w-64"
            data-testid="input-search"
          />
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          
          {showSearchResults && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-card border border-border rounded-md shadow-lg mt-1 z-50 max-h-60 overflow-auto">
              {searchResults.map((symbol) => (
                <button
                  key={symbol.id}
                  className="w-full px-3 py-2 text-left hover:bg-accent flex items-center justify-between"
                  onClick={() => handleSearchSelect(symbol)}
                  data-testid={`search-result-${symbol.symbol}`}
                >
                  <div>
                    <div className="font-mono font-medium">{symbol.symbol}</div>
                    <div className="text-xs text-muted-foreground">
                      {symbol.instrumentName}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {symbol.exchange}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        
        <Button variant="default" data-testid="button-settings">
          <Settings className="w-4 h-4 mr-2" />
          Settings
        </Button>
        
        <Button 
          variant="outline" 
          onClick={onShowLogin}
          data-testid="button-account"
        >
          <User className="w-4 h-4 mr-2" />
          Account
        </Button>
      </div>
    </header>
  );
}
