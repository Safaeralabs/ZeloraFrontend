import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Loader2, CheckCircle2 } from 'lucide-react';
import { api, ApiError } from '../services/api';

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

        <div className="rounded-3xl border border-[rgba(17,17,16,0.08)] bg-white px-7 py-8 shadow-float">
          {/* Icon */}
          <div className="mb-5 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50">
              <Mail size={26} className="text-brand-500" />
            </div>
          </div>

          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-ink-900">Revisa tu correo</h1>
            <p className="mt-2 text-sm text-ink-500 leading-relaxed">
              Enviamos un enlace de verificación a
              {email ? (
                <span className="block mt-1 font-semibold text-ink-700">{email}</span>
              ) : ' tu correo electrónico.'}
            </p>
          </div>

          <div className="space-y-3">
            {resent && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                <p className="text-sm text-emerald-700">Correo reenviado correctamente.</p>
              </div>
            )}

            {error && (
              <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
            )}

            <button
              onClick={handleResend}
              disabled={countdown > 0 || resending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[rgba(17,17,16,0.12)] bg-white py-3 text-[13px] font-semibold text-ink-700 transition hover:bg-[rgba(17,17,16,0.04)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending && <Loader2 size={14} className="animate-spin" />}
              {countdown > 0
                ? `Reenviar en ${countdown}s`
                : resending
                ? 'Enviando...'
                : 'Reenviar correo de verificación'}
            </button>
          </div>

          <div className="mt-5 space-y-1 text-center text-xs text-ink-400">
            <p>¿No ves el correo? Revisa tu carpeta de spam.</p>
            <p>
              <Link to="/login" className="font-semibold text-ink-600 hover:text-ink-800">
                Volver al inicio de sesión
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
