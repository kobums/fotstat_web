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
  ApiError,
  UNAUTHORIZED_EVENT,
  setRefreshToken,
  setToken,
} from "../api/client";
import { authApi } from "../api/endpoints";
import { SIGNUP_LOGIN_FAILED } from "./errors";
import type { AuthResponse, User } from "../api/types";

const USER_KEY = "fotstat.user";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loginEmail: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginGuest: () => Promise<void>;
  upgrade: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadUser(): User | null {
  // The backend has no "current user" endpoint, so we persist the user object
  // returned at login alongside the token to restore the session on reload.
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadUser);

  const applyAuth = useCallback((res: AuthResponse) => {
    if (res.code !== "ok" || !res.token || !res.user) {
      throw new ApiError(res.message ?? "로그인에 실패했습니다.", 400);
    }
    setToken(res.token);
    // Persist the refresh token so the session can be renewed silently after the
    // short-lived access JWT expires (otherwise the user is bounced to login).
    setRefreshToken(res.refresh ?? null);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setUser(res.user);
  }, []);

  const clearAuth = useCallback(() => {
    setToken(null);
    setRefreshToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Log out when any request reports the token is no longer valid.
  useEffect(() => {
    const handler = () => clearAuth();
    window.addEventListener(UNAUTHORIZED_EVENT, handler);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler);
  }, [clearAuth]);

  const loginEmail = useCallback(
    async (email: string, password: string) => {
      applyAuth(await authApi.loginEmail(email, password));
    },
    [applyAuth],
  );

  // POST /api/user 는 계정만 만들고 토큰을 주지 않는다. 이어서 로그인해 세션을 받는다(iOS 와 같은 흐름).
  // 로그인만 실패하면 계정은 이미 있으므로 SIGNUP_LOGIN_FAILED 로 구분해 가입 화면이 로그인 화면으로 안내하게 한다.
  const register = useCallback(
    async (email: string, password: string, name: string) => {
      await authApi.register(email, password, name);
      try {
        applyAuth(await authApi.loginEmail(email, password));
      } catch (err) {
        throw new ApiError(
          "가입은 완료됐습니다. 로그인해 주세요.",
          err instanceof ApiError ? err.status : 0,
          SIGNUP_LOGIN_FAILED,
        );
      }
    },
    [applyAuth],
  );

  const loginGuest = useCallback(async () => {
    applyAuth(await authApi.guest());
  }, [applyAuth]);

  const upgrade = useCallback(
    async (email: string, password: string, name: string) => {
      applyAuth(await authApi.upgrade(email, password, name));
    },
    [applyAuth],
  );

  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    clearAuth();
  }, [clearAuth]);

  // 명시적 로그아웃: 서버 refresh 토큰 폐기 요청을 보내기만 하고 기다리지 않는다
  // (베스트 에포트 — 실패 무시). 토큰은 요청 생성 시점에 헤더에 담기므로
  // 직후의 clearAuth와 경쟁하지 않는다.
  const logout = useCallback(() => {
    void authApi.logout().catch(() => {});
    clearAuth();
  }, [clearAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      loginEmail,
      register,
      loginGuest,
      upgrade,
      logout,
      deleteAccount,
    }),
    [user, loginEmail, register, loginGuest, upgrade, logout, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
