import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  angelBrokingCredentials: jsonb("angel_broking_credentials"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const symbols = pgTable("symbols", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull().unique(),
  exchange: text("exchange").notNull(),
  instrumentName: text("instrument_name"),
  lotSize: integer("lot_size"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const priceData = pgTable("price_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbolId: varchar("symbol_id").references(() => symbols.id),
  timeframe: text("timeframe").notNull(), // 1m, 5m, 15m, 1h, 1d
  open: decimal("open", { precision: 10, scale: 2 }),
  high: decimal("high", { precision: 10, scale: 2 }),
  low: decimal("low", { precision: 10, scale: 2 }),
  close: decimal("close", { precision: 10, scale: 2 }),
  volume: integer("volume"),
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const technicalIndicators = pgTable("technical_indicators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbolId: varchar("symbol_id").references(() => symbols.id),
  timeframe: text("timeframe").notNull(),
  rsi: decimal("rsi", { precision: 5, scale: 2 }),
  macd: decimal("macd", { precision: 10, scale: 4 }),
  macdSignal: decimal("macd_signal", { precision: 10, scale: 4 }),
  macdHistogram: decimal("macd_histogram", { precision: 10, scale: 4 }),
  sma20: decimal("sma_20", { precision: 10, scale: 2 }),
  ema50: decimal("ema_50", { precision: 10, scale: 2 }),
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tradingSignals = pgTable("trading_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbolId: varchar("symbol_id").references(() => symbols.id),
  timeframe: text("timeframe").notNull(),
  signalType: text("signal_type").notNull(), // BUY, SELL, HOLD
  entryPrice: decimal("entry_price", { precision: 10, scale: 2 }),
  targetPrice: decimal("target_price", { precision: 10, scale: 2 }),
  stopLoss: decimal("stop_loss", { precision: 10, scale: 2 }),
  confidence: decimal("confidence", { precision: 5, scale: 2 }),
  reason: text("reason"),
  isActive: boolean("is_active").default(true),
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analysisResults = pgTable("analysis_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbolId: varchar("symbol_id").references(() => symbols.id),
  timeframe: text("timeframe").notNull(),
  trend: text("trend").notNull(), // BULLISH, BEARISH, NEUTRAL
  signal: text("signal").notNull(), // BUY, SELL, HOLD
  confidence: decimal("confidence", { precision: 5, scale: 2 }),
  analysisData: jsonb("analysis_data"),
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSymbolSchema = createInsertSchema(symbols).omit({
  id: true,
  createdAt: true,
});

export const insertPriceDataSchema = createInsertSchema(priceData).omit({
  id: true,
  createdAt: true,
});

export const insertTechnicalIndicatorSchema = createInsertSchema(technicalIndicators).omit({
  id: true,
  createdAt: true,
});

export const insertTradingSignalSchema = createInsertSchema(tradingSignals).omit({
  id: true,
  createdAt: true,
});

export const insertAnalysisResultSchema = createInsertSchema(analysisResults).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Symbol = typeof symbols.$inferSelect;
export type PriceData = typeof priceData.$inferSelect;
export type TechnicalIndicator = typeof technicalIndicators.$inferSelect;
export type TradingSignal = typeof tradingSignals.$inferSelect;
export type AnalysisResult = typeof analysisResults.$inferSelect;
export type InsertSymbol = z.infer<typeof insertSymbolSchema>;
export type InsertPriceData = z.infer<typeof insertPriceDataSchema>;
export type InsertTechnicalIndicator = z.infer<typeof insertTechnicalIndicatorSchema>;
export type InsertTradingSignal = z.infer<typeof insertTradingSignalSchema>;
export type InsertAnalysisResult = z.infer<typeof insertAnalysisResultSchema>;
