import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase';
import { refreshCurrentUser } from '../services/authService';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  refreshAuthState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  emailVerified: false,
  refreshAuthState: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const refreshAuthState = async () => {
    if (!auth.currentUser) return;
    const reloaded = await refreshCurrentUser(auth.currentUser);
    setUser(reloaded);
    setEmailVerified(Boolean(reloaded?.emailVerified));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        emailVerified,
        refreshAuthState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
