import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
    const { user, isAuthenticated } = useAuth();
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const socketRef = useRef(null);

    useEffect(() => {
        if (!isAuthenticated || !user) return;

        // Connect directly to backend WebSocket (browser runs on host, port 3001 is mapped)
        const WS_URL = 'http://localhost:3001';
        console.log('[WS] Connecting to:', WS_URL, 'org:', user.organizationId);
        const s = io(WS_URL, {
            query: { organizationId: user.organizationId },
            transports: ['polling'],
            reconnection: true,
            reconnectionDelay: 2000,
            reconnectionAttempts: 5,
            withCredentials: true,
        });

        s.on('connect', () => {
            setConnected(true);
            console.log('[WS] Connected');
        });

        s.on('disconnect', () => {
            setConnected(false);
            console.log('[WS] Disconnected');
        });

        s.on('connect_error', (err) => {
            console.warn('[WS] Connection error:', err.message);
        });

        socketRef.current = s;
        setSocket(s);

        return () => {
            s.disconnect();
            socketRef.current = null;
            setSocket(null);
            setConnected(false);
        };
    }, [isAuthenticated, user]);

    const emit = useCallback((event, data) => {
        if (socketRef.current?.connected) {
            socketRef.current.emit(event, data);
        }
    }, []);

    // on() works even if socket isn't ready yet — it waits for socket state
    const on = useCallback((event, handler) => {
        const s = socketRef.current;
        if (s) {
            s.on(event, handler);
            return () => s.off(event, handler);
        }
        // Socket not ready — return a no-op cleanup
        return () => {};
    }, [socket]);

    return (
        <SocketContext.Provider value={{ socket, connected, emit, on }}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    return useContext(SocketContext);
}
