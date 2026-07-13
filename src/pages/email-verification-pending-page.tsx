import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Loader2, CheckCircle2 } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { VIOLET_LIGHT, GLASS, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

const RESEND_COOLDOWN = 60;

export function EmailVerificationPendingPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (countdown <= 0) return;
    const id = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [countdown]);

  async function handleResend() {
    if (countdown > 0 || resending || !email) return;
    setResending(true);
    setError('');
    setResent(false);
    try {
      await api.resendVerification(email);
      setResent(true);
      setCountdown(RESEND_COOLDOWN);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError('Espera un momento antes de solicitar otro enlace.');
        setCountdown(RESEND_COOLDOWN);
      } else {
        setError('No se pudo reenviar el correo. Inténtalo de nuevo.');
      }
    } finally {
      setResending(false);
    }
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

        <div className="rounded-[28px] px-7 py-8" style={{ ...GLASS, boxShadow: '0 8px 32px rgba(0,0,0,0.40)' }}>
          {/* Icon */}
          <div className="mb-5 flex justify-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.25)' }}
            >
              <Mail size={26} style={{ color: VIOLET_LIGHT }} />
            </div>
          </div>

          <div className="mb-6 text-center">
            <h1 className="font-sans text-xl font-bold text-white">Revisa tu correo</h1>
            <p className="mt-2 text-sm leading-relaxed text-white/50">
              Enviamos un enlace de verificación a
              {email ? (
                <span className="mt-1 block font-semibold text-white/80">{email}</span>
              ) : ' tu correo electrónico.'}
            </p>
          </div>

          <div className="space-y-3">
            {resent && (
              <div className="flex items-center gap-2 rounded-2xl px-4 py-3" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                <p className="text-sm text-emerald-300">Correo reenviado correctamente.</p>
              </div>
            )}

            {error && (
              <p className="rounded-2xl px-4 py-3 text-sm text-red-300" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                {error}
              </p>
            )}

            <button
              onClick={handleResend}
              disabled={countdown > 0 || resending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-[13px] font-semibold text-white/80 transition hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              style={GLASS}
            >
              {resending && <Loader2 size={14} className="animate-spin" />}
              {countdown > 0
                ? `Reenviar en ${countdown}s`
                : resending
                ? 'Enviando...'
                : 'Reenviar correo de verificación'}
            </button>
          </div>

          <div className="mt-5 space-y-1 text-center text-xs text-white/40">
            <p>¿No ves el correo? Revisa tu carpeta de spam.</p>
            <p>
              <Link to="/login" className="font-semibold text-white/70 hover:text-white">
                Volver al inicio de sesión
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
