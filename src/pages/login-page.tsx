import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Eye, EyeOff, XCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../services/api';
import { USE_MOCK_DATA } from '../lib/runtime';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { GRADIENT, VIOLET_LIGHT, GLASS, INPUT_DARK, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

const DEMO_ROWS = [
  { label: 'Admin', email: 'carlos.perez@comfaguajira.com' },
  { label: 'Asesor', email: 'laura.gutierrez@comfaguajira.com' },
];

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === 'email_not_verified') {
        navigate(`/email-verification-pending?email=${encodeURIComponent(email.trim())}`, { replace: true });
        return;
      }
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  function autofill(demoEmail: string) {
    if (!USE_MOCK_DATA) return;
    setEmail(demoEmail);
    setPassword('demo1234');
    setError('');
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
          <div className="mb-6 text-center">
            <h2 className="font-sans text-[22px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
              Bienvenido de vuelta
            </h2>
            <p className="mt-1 text-sm text-white/45">
              Inicia sesión en tu cuenta de Zelora
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/55">
                Correo electrónico
              </label>
              <div className="flex items-center gap-2 rounded-full px-4 py-3 transition" style={INPUT_DARK}>
                <Mail size={15} className="shrink-0 text-white/35" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@empresa.com"
                  className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                  onFocus={(e) => (e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT)}
                  onBlur={(e) => (e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.14)')}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-white/55">
                  Contraseña
                </label>
                <Link to="/forgot-password" className="text-xs font-medium" style={{ color: VIOLET_LIGHT }}>
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="flex items-center gap-2 rounded-full px-4 py-3 transition" style={INPUT_DARK}>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                  onFocus={(e) => (e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT)}
                  onBlur={(e) => (e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.14)')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="shrink-0 text-white/35 transition hover:text-white/60"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}
              >
                <XCircle size={14} className="shrink-0 text-red-400" />
                <p className="text-xs font-medium text-red-300">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="zl-btn mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
              style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-white/40">
            ¿No tienes cuenta?{' '}
            <Link to="/signup" className="font-semibold text-white hover:opacity-80">
              Regístrate gratis
            </Link>
          </p>

          {/* Demo credentials */}
          {USE_MOCK_DATA && (
            <div className="mt-5 rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-white/35">
                Credenciales de demo
              </p>
              <div className="space-y-2">
                {DEMO_ROWS.map(({ label, email: demoEmail }) => (
                  <div key={demoEmail} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-white/40">{label}: </span>
                      <span className="text-[10px] font-mono text-white/55">{demoEmail}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => autofill(demoEmail)}
                      className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition"
                      style={{
                        background: 'rgba(124,58,237,0.20)',
                        color: '#c4b5fd',
                        border: '1px solid rgba(167,139,250,0.25)',
                      }}
                    >
                      Autocompletar
                    </button>
                  </div>
                ))}
                <p className="text-[10px] text-white/30">
                  <span className="font-bold">Contraseña:</span> demo1234
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
