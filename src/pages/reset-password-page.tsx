import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { GRADIENT, VIOLET_LIGHT, GLASS, INPUT_DARK, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs transition-colors" style={{ color: met ? '#34d399' : 'rgba(255,255,255,0.35)' }}>
      <span className="inline-block h-1.5 w-1.5 rounded-full transition-colors" style={{ background: met ? '#34d399' : 'rgba(255,255,255,0.25)' }} />
      {label}
    </span>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const pwHas8 = password.length >= 8;
  const pwHasLetter = /[a-zA-Z]/.test(password);
  const pwHasNumber = /[0-9]/.test(password);
  const passwordValid = pwHas8 && pwHasLetter && pwHasNumber;
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const canSubmit = passwordValid && passwordsMatch && !loading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      await api.confirmPasswordReset(token, password);
      setDone(true);
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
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

        <div className="rounded-[28px] p-7 text-center" style={{ ...GLASS, boxShadow: '0 8px 32px rgba(0,0,0,0.40)' }}>
          {!token ? (
            <>
              <XCircle size={40} className="mx-auto mb-4 text-rose-400" />
              <h1 className="font-sans text-lg font-bold text-white">Enlace inválido</h1>
              <p className="mt-2 text-sm text-white/50">
                Este enlace de recuperación no es válido. Solicita uno nuevo.
              </p>
              <Link
                to="/forgot-password"
                className="zl-btn mt-5 inline-flex items-center justify-center rounded-full px-6 py-3 text-[13px] font-bold text-white transition-transform hover:scale-[1.03]"
                style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
              >
                Solicitar nuevo enlace
              </Link>
            </>
          ) : done ? (
            <>
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <CheckCircle2 size={40} className="mx-auto mb-4 text-emerald-400" />
              </motion.div>
              <h1 className="font-sans text-lg font-bold text-white">¡Contraseña actualizada!</h1>
              <p className="mt-2 text-sm text-white/50">Redirigiendo al inicio de sesión…</p>
            </>
          ) : (
            <>
              <div className="mb-6 text-left">
                <h2 className="font-sans text-[22px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
                  Crea tu nueva contraseña
                </h2>
                <p className="mt-1 text-sm text-white/45">
                  Elige una contraseña segura para tu cuenta.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-left">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">Nueva contraseña</label>
                  <div className="flex items-center gap-2 rounded-full px-4 py-3" style={INPUT_DARK}>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setPasswordTouched(true)}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                      onFocus={(e) => (e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="shrink-0 text-white/35 transition hover:text-white/60"
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {(passwordTouched || password.length > 0) ? (
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                      <PasswordRequirement met={pwHas8} label="8 caracteres" />
                      <PasswordRequirement met={pwHasLetter} label="Una letra" />
                      <PasswordRequirement met={pwHasNumber} label="Un número" />
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">Confirma tu contraseña</label>
                  <div className="flex items-center gap-2 rounded-full px-4 py-3" style={INPUT_DARK}>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite tu contraseña"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                      onFocus={(e) => (e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT)}
                      onBlur={(e) => (e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.14)')}
                    />
                  </div>
                  {confirmPassword.length > 0 && !passwordsMatch ? (
                    <p className="mt-1 text-xs text-red-300">Las contraseñas no coinciden.</p>
                  ) : null}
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
                  disabled={!canSubmit}
                  className="zl-btn mt-1 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                >
                  {loading ? <Loader2 size={15} className="animate-spin" /> : null}
                  {loading ? 'Guardando...' : 'Guardar nueva contraseña'}
                </button>
              </form>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
