import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithGoogle, signOutUser, subscribeAuthState } from '../services/authService';
import { ensureUserInitialized } from '../services/firestoreService';

interface AuthContextValue {
  user: User | null;
  loadingAuth: boolean;
  authError: string | null;
  signingIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeAuthState(async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await ensureUserInitialized(nextUser);
        } catch (err) {
          console.error('Failed to initialize user profile:', err);
        }
      }
      setLoadingAuth(false);
    });
    return unsubscribe;
  }, []);

  const signIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر تسجيل الدخول عبر Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loadingAuth,
        authError,
        signingIn,
        signIn,
        signOut,
        clearAuthError: () => setAuthError(null)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
