import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { angelBrokingService } from "./services/angelBroking";
import { signalGeneratorService } from "./services/signalGenerator";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";

const loginSchema = z.object({
  clientId: z.string().min(1),
  password: z.string().min(1),
  totp: z.string().min(1)
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const credentials = loginSchema.parse(req.body);
      const success = await angelBrokingService.login(credentials);
      
      if (success) {
        res.json({ success: true, message: "Connected to Angel Broking successfully" });
      } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ success: false, message: "Invalid request data" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      await angelBrokingService.logout();
      res.json({ success: true, message: "Disconnected from Angel Broking" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ success: false, message: "Failed to logout" });
    }
  });

  app.get("/api/auth/status", (req, res) => {
    const status = angelBrokingService.getConnectionStatus();
    res.json(status);
  });

  // Symbol routes
  app.get("/api/symbols/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }

      const symbols = await storage.searchSymbols(query);
      res.json(symbols);
    } catch (error) {
      console.error("Symbol search error:", error);
      res.status(500).json({ error: "Failed to search symbols" });
    }
  });

  app.get("/api/symbols", async (req, res) => {
    try {
      const symbols = await storage.getActiveSymbols();
      res.json(symbols);
    } catch (error) {
      console.error("Get symbols error:", error);
      res.status(500).json({ error: "Failed to get symbols" });
    }
  });

  // Market data routes
  app.get("/api/quote/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      const quote = await angelBrokingService.getQuote(symbol);
      
      if (quote) {
        res.json(quote);
      } else {
        res.status(404).json({ error: "Quote not found" });
      }
    } catch (error) {
      console.error("Get quote error:", error);
      res.status(500).json({ error: "Failed to get quote" });
    }
  });

  app.get("/api/historical/:symbolId", async (req, res) => {
    try {
      const { symbolId } = req.params;
      const { timeframe = "1m", from, to } = req.query;
      
      const fromDate = from ? new Date(from as string) : new Date(Date.now() - 24 * 60 * 60 * 1000);
      const toDate = to ? new Date(to as string) : new Date();

      const priceData = await storage.getPriceDataRange(symbolId, timeframe as string, fromDate, toDate);
      res.json(priceData);
    } catch (error) {
      console.error("Get historical data error:", error);
      res.status(500).json({ error: "Failed to get historical data" });
    }
  });

  // Technical analysis routes
  app.get("/api/indicators/:symbolId", async (req, res) => {
    try {
      const { symbolId } = req.params;
      const { timeframe = "1m" } = req.query;

      const indicators = await storage.getLatestTechnicalIndicators(symbolId, timeframe as string);
      res.json(indicators);
    } catch (error) {
      console.error("Get indicators error:", error);
      res.status(500).json({ error: "Failed to get technical indicators" });
    }
  });

  app.get("/api/signals/:symbolId", async (req, res) => {
    try {
      const { symbolId } = req.params;
      const signals = await storage.getActiveSignals(symbolId);
      res.json(signals);
    } catch (error) {
      console.error("Get signals error:", error);
      res.status(500).json({ error: "Failed to get trading signals" });
    }
  });

  app.get("/api/analysis/:symbolId", async (req, res) => {
    try {
      const { symbolId } = req.params;
      const analysisResults = await storage.getLatestAnalysisResults(symbolId);
      res.json(analysisResults);
    } catch (error) {
      console.error("Get analysis error:", error);
      res.status(500).json({ error: "Failed to get analysis results" });
    }
  });

  // Signal generation control routes
  app.post("/api/analysis/start", async (req, res) => {
    try {
      await signalGeneratorService.startAnalysis();
      res.json({ success: true, message: "Analysis started" });
    } catch (error) {
      console.error("Start analysis error:", error);
      res.status(400).json({ success: false, message: (error as Error).message });
    }
  });

  app.post("/api/analysis/stop", async (req, res) => {
    try {
      await signalGeneratorService.stopAnalysis();
      res.json({ success: true, message: "Analysis stopped" });
    } catch (error) {
      console.error("Stop analysis error:", error);
      res.status(400).json({ success: false, message: (error as Error).message });
    }
  });

  app.get("/api/analysis/status", (req, res) => {
    try {
      const status = signalGeneratorService.getStatus();
      res.json(status);
    } catch (error) {
      console.error("Get analysis status error:", error);
      res.status(500).json({ error: "Failed to get analysis status" });
    }
  });

  // User routes (basic implementation)
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(400).json({ error: "Failed to create user" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time data
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws'
  });

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to WebSocket');

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connection',
      data: { status: 'connected', timestamp: new Date().toISOString() }
    }));

    // Set up periodic price updates
    const priceUpdateInterval = setInterval(async () => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          // Send mock real-time price updates
          const symbols = await storage.getActiveSymbols();
          for (const symbol of symbols.slice(0, 5)) { // Limit to first 5 symbols
            if (angelBrokingService.isConnectionActive()) {
              const quote = await angelBrokingService.getQuote(symbol.symbol);
              if (quote) {
                const { symbol: quoteSymbol, ...quoteData } = quote;
                ws.send(JSON.stringify({
                  type: 'quote_update',
                  data: {
                    symbolId: symbol.id,
                    symbol: symbol.symbol,
                    ...quoteData
                  }
                }));
              }
            }
          }

          // Send system status updates
          const connectionStatus = angelBrokingService.getConnectionStatus();
          const analysisStatus = signalGeneratorService.getStatus();
          
          ws.send(JSON.stringify({
            type: 'system_status',
            data: {
              angelBroking: connectionStatus,
              analysis: analysisStatus,
              timestamp: new Date().toISOString()
            }
          }));

        } catch (error) {
          console.error('WebSocket update error:', error);
        }
      }
    }, 5000); // Update every 5 seconds

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        console.log('Received WebSocket message:', data);

        // Handle different message types
        switch (data.type) {
          case 'subscribe_symbol':
            // Handle symbol subscription
            console.log('Subscribing to symbol:', data.symbol);
            break;
          case 'unsubscribe_symbol':
            // Handle symbol unsubscription
            console.log('Unsubscribing from symbol:', data.symbol);
            break;
          default:
            console.log('Unknown message type:', data.type);
        }
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
      clearInterval(priceUpdateInterval);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clearInterval(priceUpdateInterval);
    });
  });

  return httpServer;
}
