import { useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { GRADIENT, GLASS, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

type State = 'ready' | 'verifying' | 'success' | 'error';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { adoptSession } = useAuth();

  const [state, setState] = useState<State>('ready');
  const [errorMessage, setErrorMessage] = useState('');
  const didVerify = useRef(false);

  // Verification only runs from this explicit tap — never automatically on
  // mount. Email security scanners (Outlook Safe Links, Mail link previews,
  // etc.) load this page in a headless browser to check for phishing before
  // the user ever sees it; an auto-fired verification would let that scan
  // alone consume the single-use token, leaving the real person with a false
  // "expired" error.
  async function handleConfirm() {
    if (!token || didVerify.current) return;
    didVerify.current = true;
    setState('verifying');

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
      didVerify.current = false;
    }
  }

  if (!token) {
    return (
      <div
        className="flex min-h-screen items-center justify-center px-4"
        style={{ background: PAGE_BG, fontFamily: '"Manrope", system-ui, sans-serif' }}
      >
        <style>{BRAND_FX_CSS}</style>
        <BrandBackground />
        <p className="relative z-10 text-sm text-white/60">Enlace de verificación inválido.</p>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-12"
      style={{ background: PAGE_BG, fontFamily: '"Manrope", system-ui, sans-serif' }}
    >
      <style>{BRAND_FX_CSS}</style>
      <BrandBackground />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-sm"
      >
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <ZeloraLogo size={48} textSize={20} stacked />
        </div>

        <div className="rounded-[28px] px-7 py-10 text-center" style={{ ...GLASS, boxShadow: '0 8px 32px rgba(0,0,0,0.40)' }}>
          {state === 'ready' && (
            <>
              <h1 className="font-sans text-lg font-bold text-white">Confirma tu correo</h1>
              <p className="mt-2 text-sm text-white/50">Toca el botón para activar tu cuenta.</p>
              <button
                type="button"
                onClick={handleConfirm}
                className="zl-btn mt-5 inline-flex items-center justify-center rounded-full px-6 py-3 text-[13px] font-bold text-white transition-transform hover:scale-[1.03]"
                style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
              >
                Confirmar mi correo
              </button>
            </>
          )}

          {state === 'verifying' && (
            <>
              <Loader2 size={36} className="mx-auto mb-4 animate-spin" style={{ color: '#a78bfa' }} />
              <h1 className="font-sans text-lg font-bold text-white">Verificando tu correo…</h1>
            </>
          )}

          {state === 'success' && (
            <>
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <CheckCircle2 size={40} className="mx-auto mb-4 text-emerald-400" />
              </motion.div>
              <h1 className="font-sans text-lg font-bold text-white">¡Correo verificado!</h1>
              <p className="mt-2 text-sm text-white/50">Redirigiendo a la configuración inicial…</p>
            </>
          )}

          {state === 'error' && (
            <>
              <XCircle size={40} className="mx-auto mb-4 text-rose-400" />
              <h1 className="font-sans text-lg font-bold text-white">Enlace inválido o expirado</h1>
              <p className="mt-2 text-sm text-white/50">{errorMessage}</p>
              <Link
                to="/login"
                className="zl-btn mt-5 inline-flex items-center justify-center rounded-full px-6 py-3 text-[13px] font-bold text-white transition-transform hover:scale-[1.03]"
                style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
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
