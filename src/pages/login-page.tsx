import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Eye, EyeOff, XCircle, Loader2, MessageSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../services/api';
import { USE_MOCK_DATA } from '../lib/runtime';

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
      style={{
        background: '#17103a',
        backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.10) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      {/* Subtle violet glow orbs */}
      <div
        aria-hidden
        style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
          background: [
            'radial-gradient(ellipse 60% 50% at 80% 10%, rgba(139,92,246,0.18) 0%, transparent 65%)',
            'radial-gradient(ellipse 50% 45% at 15% 80%, rgba(109,40,217,0.14) 0%, transparent 60%)',
          ].join(','),
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-[380px]"
      >
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-float"
            style={{ background: '#7c3aed' }}
          >
            <MessageSquare size={22} className="text-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-white">Zelora</span>
        </div>

        {/* Card */}
        <div
          className="rounded-3xl p-7"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.10)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          <div className="mb-6 text-center">
            <h2 className="text-[22px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
              Bienvenido de vuelta
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Inicia sesión en tu cuenta de Zelora
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>
                Correo electrónico
              </label>
              <div
                className="flex items-center gap-2 rounded-2xl px-3 py-2.5 transition"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                <Mail size={15} style={{ color: 'rgba(255,255,255,0.35)', flexShrink: 0 }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@empresa.com"
                  className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>
                  Contraseña
                </label>
                <a href="#" className="text-xs font-medium" style={{ color: 'rgba(139,92,246,0.85)' }}>
                  ¿Olvidaste tu contraseña?
                </a>
              </div>
              <div
                className="flex items-center gap-2 rounded-2xl px-3 py-2.5 transition"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="shrink-0 transition"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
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
              className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-[13px] font-semibold text-white shadow-card transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 mt-2"
              style={{ background: '#7c3aed' }}
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'rgba(255,255,255,0.40)' }}>
            ¿No tienes cuenta?{' '}
            <Link to="/signup" className="font-semibold text-white hover:opacity-80">
              Regístrate gratis
            </Link>
          </p>

          {/* Demo credentials */}
          {USE_MOCK_DATA && (
            <div
              className="mt-5 rounded-2xl p-4"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <p className="mb-3 text-xs font-bold uppercase" style={{ color: 'rgba(255,255,255,0.35)', letterSpacing: '0.14em' }}>
                Credenciales de demo
              </p>
              <div className="space-y-2">
                {DEMO_ROWS.map(({ label, email: demoEmail }) => (
                  <div key={demoEmail} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold" style={{ color: 'rgba(255,255,255,0.40)' }}>{label}: </span>
                      <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.55)' }}>{demoEmail}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => autofill(demoEmail)}
                      className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition"
                      style={{
                        background: 'rgba(139,92,246,0.20)',
                        color: '#c4b5fd',
                        border: '1px solid rgba(139,92,246,0.25)',
                      }}
                    >
                      Autocompletar
                    </button>
                  </div>
                ))}
                <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.30)' }}>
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
