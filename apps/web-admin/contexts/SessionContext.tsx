import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { session } from '../services';

interface SessionUser {
    _id?: string;
    email?: string;
    name?: string;
    [key: string]: unknown;
}

interface SessionContextType {
    isLoggedIn: boolean | null;
    isCheckingSession: boolean;
    user: SessionUser | null;
    checkSession: () => Promise<void>;
    logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
    const [isCheckingSession, setIsCheckingSession] = useState(true);
    const [user, setUser] = useState<SessionUser | null>(null);

    const checkSession = useCallback(async () => {
        try {
            setIsCheckingSession(true);
            // Ensure session manager reads from storage
            const active = session.active;
            const currentUser = session.getUser();

            console.log('[SessionContext] Checking session, active:', active);

            if (active) {
                setIsLoggedIn(true);
                setUser(currentUser);
            } else {
                setIsLoggedIn(false);
                setUser(null);
            }
        } catch (error) {
            console.error('[SessionContext] Error checking session:', error);
            setIsLoggedIn(false);
            setUser(null);
        } finally {
            setIsCheckingSession(false);
        }
    }, []);

    const logout = useCallback(async () => {
        await session.end();
        checkSession();
    }, [checkSession]);

    useEffect(() => {
        checkSession();

        // Listen for session invalidation (e.g. 401s)
        const unsubscribe = session.onInvalidation(() => {
            checkSession();
        });

        return () => {
            unsubscribe();
        };
    }, [checkSession]);

    return (
        <SessionContext.Provider value={{ isLoggedIn, isCheckingSession, user, checkSession, logout }}>
            {children}
        </SessionContext.Provider>
    );
}

export function useSession() {
    const context = useContext(SessionContext);
    if (context === undefined) {
        throw new Error('useSession must be used within a SessionProvider');
    }
    return context;
}
