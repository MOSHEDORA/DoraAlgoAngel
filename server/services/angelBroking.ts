import { z } from "zod";

export interface AngelBrokingCredentials {
  clientId: string;
  password: string;
  totp: string;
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

export interface HistoricalData {
  symbol: string;
  timeframe: string;
  data: {
    timestamp: Date;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[];
}

export class AngelBrokingService {
  private apiKey: string;
  private accessToken?: string;
  private isConnected = false;

  constructor() {
    this.apiKey = process.env.ANGEL_BROKING_API_KEY || process.env.ANGEL_API_KEY || "";
    if (!this.apiKey) {
      console.warn("Angel Broking API key not found in environment variables");
    }
  }

  async login(credentials: AngelBrokingCredentials): Promise<boolean> {
    try {
      // In a real implementation, this would make an actual API call to Angel Broking
      // For development/demo, we simulate the authentication process with mock responses
      
      // Validate input credentials
      if (!credentials.clientId || !credentials.password || !credentials.totp) {
        throw new Error("Missing required credentials");
      }

      // Simulate API call to Angel Broking login endpoint
      const response = await this.makeApiCall('/login', {
        method: 'POST',
        body: JSON.stringify({
          clientcode: credentials.clientId,
          password: credentials.password,
          totp: credentials.totp
        })
      });

      if (response.status === 'success') {
        this.accessToken = response.data.jwtToken;
        this.isConnected = true;
        return true;
      }

      return false;
    } catch (error) {
      console.error("Angel Broking login failed:", error);
      return false;
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.accessToken) {
        await this.makeApiCall('/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`
          }
        });
      }
    } catch (error) {
      console.error("Angel Broking logout failed:", error);
    } finally {
      this.accessToken = undefined;
      this.isConnected = false;
    }
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    if (!this.isConnected || !this.accessToken) {
      throw new Error("Not connected to Angel Broking");
    }

    try {
      const response = await this.makeApiCall(`/quote/${symbol}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (response.status === 'success' && response.data) {
        const data = response.data;
        return {
          symbol: data.symbolname,
          ltp: parseFloat(data.ltp),
          open: parseFloat(data.open),
          high: parseFloat(data.high),
          low: parseFloat(data.low),
          close: parseFloat(data.close),
          volume: parseInt(data.volume),
          change: parseFloat(data.netchange),
          changePercent: parseFloat(data.pchange),
          timestamp: new Date()
        };
      }

      return null;
    } catch (error) {
      console.error("Failed to get quote for", symbol, error);
      return null;
    }
  }

  async getHistoricalData(
    symbol: string, 
    timeframe: string, 
    fromDate: Date, 
    toDate: Date
  ): Promise<HistoricalData | null> {
    if (!this.isConnected || !this.accessToken) {
      throw new Error("Not connected to Angel Broking");
    }

    try {
      const response = await this.makeApiCall('/historical', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          exchange: 'NSE',
          symboltoken: symbol,
          interval: this.mapTimeframeToInterval(timeframe),
          fromdate: fromDate.toISOString().split('T')[0],
          todate: toDate.toISOString().split('T')[0]
        })
      });

      if (response.status === 'success' && response.data) {
        return {
          symbol,
          timeframe,
          data: response.data.map((item: any) => ({
            timestamp: new Date(item.timestamp),
            open: parseFloat(item.open),
            high: parseFloat(item.high),
            low: parseFloat(item.low),
            close: parseFloat(item.close),
            volume: parseInt(item.volume)
          }))
        };
      }

      return null;
    } catch (error) {
      console.error("Failed to get historical data for", symbol, error);
      return null;
    }
  }

  async searchSymbols(query: string): Promise<any[]> {
    if (!this.isConnected || !this.accessToken) {
      throw new Error("Not connected to Angel Broking");
    }

    try {
      const response = await this.makeApiCall(`/search/${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (response.status === 'success' && response.data) {
        return response.data.map((item: any) => ({
          symbol: item.symbol,
          name: item.name,
          exchange: item.exch_seg,
          token: item.symboltoken
        }));
      }

      return [];
    } catch (error) {
      console.error("Failed to search symbols:", error);
      return [];
    }
  }

  private async makeApiCall(endpoint: string, options: RequestInit = {}): Promise<any> {
    // In a real implementation, this would make actual HTTP requests to Angel Broking API
    // For development purposes, we'll simulate responses
    
    // Note: In production, this would require a valid API key
    // For development/demo mode, we provide mock responses without requiring credentials

    // Simulate different responses based on endpoint
    if (endpoint === '/login') {
      return {
        status: 'success',
        data: {
          jwtToken: 'mock_jwt_token_' + Date.now(),
          clientcode: 'mock_client'
        }
      };
    }

    if (endpoint.startsWith('/quote/')) {
      // Generate realistic mock stock data
      const basePrice = 2400 + Math.random() * 200;
      const change = (Math.random() - 0.5) * 50;
      
      return {
        status: 'success',
        data: {
          symbolname: endpoint.split('/')[2],
          ltp: (basePrice + change).toFixed(2),
          open: basePrice.toFixed(2),
          high: (basePrice + Math.abs(change) + Math.random() * 20).toFixed(2),
          low: (basePrice - Math.abs(change) - Math.random() * 20).toFixed(2),
          close: (basePrice - 5 + Math.random() * 10).toFixed(2),
          volume: Math.floor(1000000 + Math.random() * 2000000).toString(),
          netchange: change.toFixed(2),
          pchange: (change / basePrice * 100).toFixed(2)
        }
      };
    }

    if (endpoint === '/historical') {
      // Generate mock historical data
      const data = [];
      const startPrice = 2400;
      let currentPrice = startPrice;
      
      for (let i = 0; i < 100; i++) {
        const change = (Math.random() - 0.5) * 20;
        currentPrice += change;
        
        data.push({
          timestamp: new Date(Date.now() - (100 - i) * 60000).toISOString(),
          open: currentPrice.toFixed(2),
          high: (currentPrice + Math.random() * 10).toFixed(2),
          low: (currentPrice - Math.random() * 10).toFixed(2),
          close: (currentPrice + change).toFixed(2),
          volume: Math.floor(10000 + Math.random() * 50000).toString()
        });
      }

      return {
        status: 'success',
        data
      };
    }

    if (endpoint.startsWith('/search/')) {
      const query = decodeURIComponent(endpoint.split('/')[2]);
      const mockSymbols = [
        { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', exch_seg: 'NSE', symboltoken: '2885' },
        { symbol: 'TCS', name: 'Tata Consultancy Services', exch_seg: 'NSE', symboltoken: '11536' },
        { symbol: 'INFY', name: 'Infosys Limited', exch_seg: 'NSE', symboltoken: '1594' },
        { symbol: 'HDFCBANK', name: 'HDFC Bank Limited', exch_seg: 'NSE', symboltoken: '1333' },
        { symbol: 'ICICIBANK', name: 'ICICI Bank Limited', exch_seg: 'NSE', symboltoken: '4963' }
      ];

      return {
        status: 'success',
        data: mockSymbols.filter(s => 
          s.symbol.toLowerCase().includes(query.toLowerCase()) ||
          s.name.toLowerCase().includes(query.toLowerCase())
        )
      };
    }

    throw new Error(`Unknown endpoint: ${endpoint}`);
  }

  private mapTimeframeToInterval(timeframe: string): string {
    const mapping: { [key: string]: string } = {
      '1m': 'ONE_MINUTE',
      '5m': 'FIVE_MINUTE',
      '15m': 'FIFTEEN_MINUTE',
      '1h': 'ONE_HOUR',
      '1d': 'ONE_DAY'
    };
    return mapping[timeframe] || 'ONE_MINUTE';
  }

  isConnectionActive(): boolean {
    return this.isConnected;
  }

  getConnectionStatus(): { connected: boolean; lastUpdate?: Date } {
    return {
      connected: this.isConnected,
      lastUpdate: this.isConnected ? new Date() : undefined
    };
  }
}

export const angelBrokingService = new AngelBrokingService();
