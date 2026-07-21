import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import type { ReactNode } from 'react';

/**
 * Every authenticated user must finish onboarding before reaching the rest
 * of the app — no exceptions, including accounts that hit an error during
 * signup/verification and then logged in directly. We check once per
 * session (this component's effect only re-runs if the route tree
 * remounts, which a normal in-app navigation between protected pages does
 * not trigger) rather than on every navigation.
 */
type OnboardingGateState = 'checking' | 'needs_onboarding' | 'clear' | 'check_failed';

export function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const [gate, setGate] = useState<OnboardingGateState>('checking');

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setGate('checking');
    api.getOnboardingProfile()
      .then((profile) => {
        if (cancelled) return;
        setGate(profile.initial_onboarding_completed ? 'clear' : 'needs_onboarding');
      })
      .catch(() => {
        // Network/server error checking onboarding status: fail open rather
        // than locking an already-onboarded user out of the app entirely.
        if (!cancelled) setGate('check_failed');
      });
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  if (gate === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
      </div>
    );
  }

  if (gate === 'needs_onboarding' && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
