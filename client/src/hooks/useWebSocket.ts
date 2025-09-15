import { useState, useEffect, useRef } from "react";

interface UseWebSocketProps {
  url?: string;
  protocols?: string | string[];
  onOpen?: (event: Event) => void;
  onMessage?: (event: MessageEvent) => void;
  onError?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
  shouldReconnect?: boolean;
  reconnectInterval?: number;
}

export function useWebSocket(
  path: string,
  options: UseWebSocketProps = {}
): {
  isConnected: boolean;
  lastMessage: string | null;
  sendMessage: (message: string) => void;
  disconnect: () => void;
} {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const {
    protocols,
    onOpen,
    onMessage,
    onError,
    onClose,
    shouldReconnect = true,
    reconnectInterval = 3000,
  } = options;

  const connect = () => {
    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}${path}`;
      
      const socket = new WebSocket(wsUrl, protocols);
      
      socket.onopen = (event) => {
        console.log("WebSocket connected");
        setIsConnected(true);
        onOpen?.(event);
        
        // Clear any pending reconnection attempts
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      socket.onmessage = (event) => {
        setLastMessage(event.data);
        onMessage?.(event);
      };

      socket.onerror = (event) => {
        console.error("WebSocket error:", event);
        onError?.(event);
      };

      socket.onclose = (event) => {
        console.log("WebSocket disconnected");
        setIsConnected(false);
        socketRef.current = null;
        onClose?.(event);

        // Attempt to reconnect if enabled and not a manual close
        if (shouldReconnect && !event.wasClean) {
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log("Attempting to reconnect WebSocket...");
            connect();
          }, reconnectInterval);
        }
      };

      socketRef.current = socket;
    } catch (error) {
      console.error("Failed to create WebSocket connection:", error);
    }
  };

  const sendMessage = (message: string) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(message);
    } else {
      console.warn("WebSocket is not connected. Cannot send message:", message);
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.close(1000, "Manual disconnect");
      socketRef.current = null;
    }
  };

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [path]);

  return {
    isConnected,
    lastMessage,
    sendMessage,
    disconnect,
  };
}
