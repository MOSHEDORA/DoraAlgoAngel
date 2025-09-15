# Overview

TradeBot Pro is a full-stack trading automation platform built with React and Express. The application provides real-time stock market analysis, technical indicator calculations, and automated trading signal generation integrated with Angel Broking API. It features a modern dashboard for monitoring multiple trading symbols, analyzing price data across different timeframes, and visualizing technical indicators like RSI, MACD, and moving averages.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client uses a modern React setup with TypeScript and Vite for fast development. The UI is built with shadcn/ui components providing a consistent design system using Radix UI primitives and Tailwind CSS for styling. State management is handled through TanStack Query for server state and React hooks for local state. The application follows a component-based architecture with clear separation between pages, components, and utility functions.

## Backend Architecture

The server runs on Express with TypeScript, implementing a RESTful API design. Database operations use Drizzle ORM with PostgreSQL for type-safe database interactions. The backend includes WebSocket support for real-time data streaming to clients. Services are organized into distinct modules for Angel Broking integration, technical analysis calculations, and signal generation.

## Database Design

PostgreSQL database with Drizzle ORM manages relational data including users, trading symbols, price data, technical indicators, trading signals, and analysis results. The schema supports multiple timeframes for historical data and tracks technical indicator values over time. Foreign key relationships maintain data integrity between symbols and their associated price/indicator data.

## Real-time Communication

WebSocket connections provide live updates for stock quotes, trading signals, and analysis results. The client automatically reconnects on connection loss and handles different message types for various real-time events.

## Authentication & Integration

The system integrates with Angel Broking API for market data access and trading capabilities. User credentials are securely stored and managed, with login/logout functionality for API connections. The application tracks connection status and provides feedback to users.

## Analysis Engine

Automated technical analysis runs on configurable intervals, calculating indicators like RSI, MACD, and moving averages. The signal generation service processes multiple symbols simultaneously and stores results for historical tracking. Analysis can be started/stopped through the API with real-time status updates.

# External Dependencies

- **Angel Broking API**: Stock market data, real-time quotes, and trading operations
- **PostgreSQL**: Primary database using Neon serverless hosting
- **WebSocket**: Real-time data streaming between client and server
- **Radix UI**: Accessible component primitives for the user interface
- **Tailwind CSS**: Utility-first CSS framework for styling
- **TanStack Query**: Server state management and data fetching
- **Drizzle ORM**: Type-safe database operations and migrations
- **shadcn/ui**: Pre-built component library built on Radix UI