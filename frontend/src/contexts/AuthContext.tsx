import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiRequest,
  AUTH_EXPIRED_EVENT,
  clearStoredSession,
  getStoredSession,
  IS_DEMO_MODE,
  saveStoredSession,
  type StoredSession,
} from "../services/api-client";
import type { AuthUser } from "../types/domain";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const DEMO_LOGGED_OUT_KEY = "dalila_studio_demo_logged_out";

const DEMO_FALLBACK_USER: AuthUser = {
  id: "demo-admin-dalila",
  name: "Dalila de Paula",
  email: "dalila@studiouna.com",
};

const AuthContext = createContext<AuthContextValue | null>(null);

function detectDeviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return "iPad";
  }
  if (/iPhone/i.test(ua)) {
    return "iPhone";
  }
  if (/Android/i.test(ua)) {
    return "Android";
  }
  return "Desktop";
}

function getInitialUser(): AuthUser | null {
  const stored = getStoredSession()?.user ?? null;
  if (stored) {
    return stored;
  }
  if (IS_DEMO_MODE && sessionStorage.getItem(DEMO_LOGGED_OUT_KEY) !== "true") {
    return DEMO_FALLBACK_USER;
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getInitialUser);

  useEffect(() => {
    const handleExpired = (): void => {
      clearStoredSession();
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  useEffect(() => {
    if (IS_DEMO_MODE) return;
    const stored = getStoredSession();
    if (!stored) return;

    void apiRequest<{ user: AuthUser }>("/api/auth/me")
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {});
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<StoredSession>("/api/auth/login", {
      method: "POST",
      body: {
        email,
        password,
        deviceLabel: detectDeviceLabel(),
      },
      skipAuth: true,
    });

    sessionStorage.removeItem(DEMO_LOGGED_OUT_KEY);
    saveStoredSession(data);
    setUser(data.user);
  }, []);

  const signOut = useCallback(async () => {
    const session = getStoredSession();
    if (session?.refreshToken) {
      try {
        await apiRequest<void>("/api/auth/logout", {
          method: "POST",
          body: { refreshToken: session.refreshToken },
          skipAuth: true,
        });
      } catch {
      }
    }
    if (IS_DEMO_MODE) {
      sessionStorage.setItem(DEMO_LOGGED_OUT_KEY, "true");
    }
    clearStoredSession();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isDemoMode: IS_DEMO_MODE,
      signIn,
      signOut,
    }),
    [user, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser utilizado dentro de AuthProvider.");
  }
  return context;
}
