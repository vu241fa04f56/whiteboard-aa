import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';

interface GoogleJwtPayload {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
  exp?: number;
  iat?: number;
}

export interface GoogleUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  givenName?: string;
  credential: string;
  accessToken?: string;
  expiresAt: number;
  isGuest?: boolean;
}

interface AuthContextValue {
  user: GoogleUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  driveToken: string | null;
  setDriveToken: (token: string | null) => void;
  loginWithCredential: (credential: string, accessToken?: string) => void;
  loginAsGuest: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = 'onenote_studio_google_auth';

function credentialToUser(credential: string): GoogleUser | null {
  if (credential === 'guest_token') {
    return {
      id: 'usr_guest',
      email: 'guest@onenote.studio',
      name: 'Guest User',
      picture: '',
      givenName: 'Guest',
      credential: 'guest_token',
      expiresAt: Date.now() + 864000000,
      isGuest: true,
    };
  }

  try {
    const decoded = jwtDecode<GoogleJwtPayload>(credential);
    const now = Date.now();
    if (decoded.exp && decoded.exp * 1000 < now + 60_000) {
      return null;
    }
    return {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name || decoded.email.split('@')[0],
      picture: decoded.picture || '',
      givenName: decoded.given_name,
      credential,
      expiresAt: decoded.exp ? decoded.exp * 1000 : now + 3600_000,
    };
  } catch {
    return null;
  }
}

interface StoredAuth {
  credential: string;
  driveToken?: string;
  savedAt: number;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [driveToken, setDriveTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored: StoredAuth = JSON.parse(raw);
        const restored = credentialToUser(stored.credential);
        if (restored) {
          if (stored.driveToken) {
            restored.accessToken = stored.driveToken;
            setDriveTokenState(stored.driveToken);
          }
          setUser(restored);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setDriveToken = useCallback((token: string | null) => {
    setDriveTokenState(token);
    setUser((prev) => (prev ? { ...prev, accessToken: token || undefined } : null));
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored: StoredAuth = JSON.parse(raw);
        stored.driveToken = token || undefined;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      }
    } catch {
      // ignore
    }
  }, []);

  const loginWithCredential = useCallback((credential: string, accessToken?: string) => {
    const parsed = credentialToUser(credential);
    if (!parsed) return;
    if (accessToken) {
      parsed.accessToken = accessToken;
      setDriveTokenState(accessToken);
    }
    const toStore: StoredAuth = { credential, driveToken: accessToken, savedAt: Date.now() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // localStorage might be unavailable
    }
    setUser(parsed);
  }, []);

  const loginAsGuest = useCallback(() => {
    const guestUser: GoogleUser = {
      id: 'usr_guest',
      email: 'guest@onenote.studio',
      name: 'Guest User',
      picture: '',
      givenName: 'Guest',
      credential: 'guest_token',
      expiresAt: Date.now() + 864000000,
      isGuest: true,
    };
    const toStore: StoredAuth = { credential: 'guest_token', savedAt: Date.now() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore
    }
    setUser(guestUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setDriveTokenState(null);
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    driveToken,
    setDriveToken,
    loginWithCredential,
    loginAsGuest,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
