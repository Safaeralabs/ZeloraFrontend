import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { api, ApiError } from '../services/api';
import { USE_MOCK_DATA } from '../lib/runtime';

export interface AgentInfo {
  id: string;
  nombre: string;
  email: string;
  rol: string;
}

export interface SessionTokens {
  access: string;
  refresh: string;
  user: { id: string; nombre: string; apellido?: string; email: string; rol?: string };
}

interface AuthContextValue {
  agent: AgentInfo | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  adoptSession: (data: SessionTokens) => void;
  logout: () => void;
  refreshAgent: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  orgName: string;
}

function decodeJwtClaims(token: string): Record<string, unknown> {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('comfa_token');
      const storedAgent = localStorage.getItem('comfa_agent');
      if (storedToken && storedAgent) {
        setToken(storedToken);
        setAgent(JSON.parse(storedAgent) as AgentInfo);
      }
    } catch {
      // ignore parse errors
    } finally {
      setInitialized(true);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    let apiSuccess = false;

    try {
      const data = await api.login(email, password);
      if (data.access && data.user) {
        const agentInfo: AgentInfo = {
          id: data.user.id,
          nombre: [data.user.nombre, data.user.apellido].filter(Boolean).join(' ').trim() || data.user.nombre,
          email: data.user.email,
          rol: data.user.rol ?? 'asesor',
        };
        localStorage.setItem('comfa_token', data.access);
        localStorage.setItem('comfa_refresh', data.refresh);
        localStorage.setItem('comfa_agent', JSON.stringify(agentInfo));
        // A fresh login is a fresh "session" for once-per-session prompts —
        // otherwise a prompt shown for a previous account/org in this same
        // browser tab silently never reappears for the new one.
        sessionStorage.removeItem('zelora_channel_prompt_shown');
        sessionStorage.removeItem('zelora_payment_prompt_shown');
        setToken(data.access);
        setAgent(agentInfo);
        apiSuccess = true;
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === 'email_not_verified') {
        throw err;
      }
      // network error — fall through to demo check
    }

    if (apiSuccess) return;

    if (USE_MOCK_DATA) {
      throw new Error('El modo mock no esta habilitado en este entorno');
    }

    throw new Error('Credenciales inválidas');
  }, []);

  // Adopt tokens obtained outside the login form (e.g. email verification
  // auto-login) so in-app navigation to protected routes works without a reload.
  const adoptSession = useCallback((data: SessionTokens) => {
    const agentInfo: AgentInfo = {
      id: data.user.id,
      nombre: [data.user.nombre, data.user.apellido].filter(Boolean).join(' ').trim() || data.user.nombre,
      email: data.user.email,
      rol: data.user.rol ?? 'asesor',
    };
    localStorage.setItem('comfa_token', data.access);
    localStorage.setItem('comfa_refresh', data.refresh);
    localStorage.setItem('comfa_agent', JSON.stringify(agentInfo));
    sessionStorage.removeItem('zelora_channel_prompt_shown');
    setToken(data.access);
    setAgent(agentInfo);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('comfa_token');
    localStorage.removeItem('comfa_refresh');
    localStorage.removeItem('comfa_agent');
    setToken(null);
    setAgent(null);
    window.location.href = '/login';
  }, []);

  const refreshAgent = useCallback(async () => {
    if (!localStorage.getItem('comfa_token')) return;
    const profile = await api.getMyAgentProfile();
    const agentInfo: AgentInfo = {
      id: profile.id,
      nombre: profile.full_name?.trim() || [profile.nombre, profile.apellido].filter(Boolean).join(' ').trim() || profile.nombre,
      email: profile.email,
      rol: profile.rol ?? 'asesor',
    };
    localStorage.setItem('comfa_agent', JSON.stringify(agentInfo));
    setAgent(agentInfo);
  }, []);

  const isAuthenticated = !!token && !!agent;
  const isAdmin = agent?.rol === 'admin';
  const orgName = useMemo(() => {
    if (!token) return '';
    const claim = decodeJwtClaims(token).org_name;
    return typeof claim === 'string' ? claim : '';
  }, [token]);

  // Don't render children until hydration is complete
  if (!initialized) return null;

  return (
    <AuthContext.Provider value={{ agent, token, login, adoptSession, logout, refreshAgent, isAuthenticated, isAdmin, orgName }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
