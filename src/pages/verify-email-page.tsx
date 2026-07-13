import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, MessageSquare } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

type State = 'verifying' | 'success' | 'error';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { adoptSession } = useAuth();

  const [state, setState] = useState<State>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const didVerify = useRef(false);

  useEffect(() => {
    if (!token || didVerify.current) return;
    didVerify.current = true;

    async function verify() {
      try {
        const data = await api.verifyEmail(token);
        adoptSession(data);
        setState('success');
        setTimeout(() => navigate('/onboarding', { replace: true }), 1500);
      } catch (err) {
        const msg = err instanceof ApiError
          ? err.message
          : 'El enlace no es válido o ha expirado.';
        setErrorMessage(msg);
        setState('error');
      }
    }

    verify();
  }, [token, navigate, adoptSession]);

  if (!token) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: '#17103a', backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.18) 1px, transparent 1px)', backgroundSize: '28px 28px' }}
      >
        <p className="text-sm text-white/60">Enlace de verificación inválido.</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: '#17103a', backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.18) 1px, transparent 1px)', backgroundSize: '28px 28px' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-card">
            <MessageSquare size={22} />
          </div>
          <span className="text-xl font-black tracking-tight text-white">Zelora</span>
        </div>

        <div className="rounded-3xl border border-[rgba(17,17,16,0.08)] bg-white px-7 py-10 shadow-float text-center">
          {state === 'verifying' && (
            <>
              <Loader2 size={36} className="mx-auto mb-4 animate-spin text-brand-500" />
              <h1 className="text-lg font-bold text-ink-900">Verificando tu correo…</h1>
            </>
          )}

          {state === 'success' && (
            <>
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <CheckCircle2 size={40} className="mx-auto mb-4 text-emerald-500" />
              </motion.div>
              <h1 className="text-lg font-bold text-ink-900">¡Correo verificado!</h1>
              <p className="mt-2 text-sm text-ink-500">Redirigiendo a la configuración inicial…</p>
            </>
          )}

          {state === 'error' && (
            <>
              <XCircle size={40} className="mx-auto mb-4 text-rose-500" />
              <h1 className="text-lg font-bold text-ink-900">Enlace inválido o expirado</h1>
              <p className="mt-2 text-sm text-ink-500">{errorMessage}</p>
              <Link
                to="/login"
                className="mt-5 inline-block rounded-full bg-brand-500 px-6 py-2.5 text-[13px] font-semibold text-white"
              >
                Volver al inicio de sesión
              </Link>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
