import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { GRADIENT, VIOLET_LIGHT, GLASS, INPUT_DARK, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      await api.requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el correo. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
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
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-[380px]"
      >
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <ZeloraLogo size={48} textSize={20} stacked />
        </div>

        {/* Card */}
        <div className="rounded-[28px] p-7" style={{ ...GLASS, boxShadow: '0 8px 32px rgba(0,0,0,0.40)' }}>
          {!sent ? (
            <>
              <div className="mb-6 text-center">
                <h2 className="font-sans text-[22px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
                  ¿Olvidaste tu contraseña?
                </h2>
                <p className="mt-1 text-sm text-white/45">
                  Te enviamos un enlace para crear una nueva.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">
                    Correo electrónico
                  </label>
                  <div className="flex items-center gap-2 rounded-full px-4 py-3 transition" style={INPUT_DARK}>
                    <Mail size={15} className="shrink-0 text-white/35" />
                    <input
                      type="email"
                      required
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@empresa.com"
                      className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                      onFocus={(e) => (e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT)}
                      onBlur={(e) => (e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.14)')}
                    />
                  </div>
                </div>

                {error && (
                  <div
                    className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                    style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}
                  >
                    <p className="text-xs font-medium text-red-300">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="zl-btn mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center">
              <div className="mb-5 flex justify-center">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.25)' }}
                >
                  <CheckCircle2 size={26} style={{ color: VIOLET_LIGHT }} />
                </div>
              </div>
              <h2 className="font-sans text-[20px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
                Revisa tu correo
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/50">
                Si <span className="font-semibold text-white/80">{email}</span> tiene una cuenta,
                te enviamos un enlace para restablecer tu contraseña.
              </p>
            </div>
          )}

          <Link
            to="/login"
            className="mt-6 flex items-center justify-center gap-1.5 text-sm font-semibold text-white/60 transition hover:text-white"
          >
            <ArrowLeft size={14} />
            Volver al inicio de sesión
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
