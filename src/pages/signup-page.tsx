import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, CheckCircle2, Eye, EyeOff, Loader2, Mail, Sparkles, User } from 'lucide-react';
import { api } from '../services/api';
import { useNotification } from '../contexts/NotificationContext';
import { ZeloraLogo } from '../components/brand/zelora-logo';
import { BrandBackground } from '../components/brand/brand-background';
import { GRADIENT, VIOLET_LIGHT, GLASS, INPUT_DARK, PAGE_BG, BRAND_FX_CSS } from '../components/brand/brand-styles';

const BRAND_NAME_PLACEHOLDERS = [
  'Ej: Valdiri Move',
  'Ej: FitZone',
  'Ej: Natura Colombia',
  'Ej: TechHouse',
  'Ej: La Boutique',
  'Ej: Mundo Activo',
];

function useCyclePlaceholder(items: string[], interval = 3000) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), interval);
    return () => clearInterval(id);
  }, [items.length, interval]);
  return items[index];
}

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <span
      className="flex items-center gap-1.5 text-xs transition-colors"
      style={{ color: met ? '#34d399' : 'rgba(255,255,255,0.35)' }}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full transition-colors"
        style={{ background: met ? '#34d399' : 'rgba(255,255,255,0.25)' }}
      />
      {label}
    </span>
  );
}

/** Focus/blur handlers that tint a pill input's border, matching the landing page's email field. */
function focusRing(e: React.FocusEvent<HTMLInputElement>) {
  e.currentTarget.parentElement!.style.borderColor = VIOLET_LIGHT;
}
function blurRing(defaultColor: string) {
  return (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.parentElement!.style.borderColor = defaultColor;
  };
}

export default function SignupPage() {
  const navigate = useNavigate();
  const { showError } = useNotification();

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [checkingCompany, setCheckingCompany] = useState(false);
  const [companyAvailable, setCompanyAvailable] = useState(false);
  const [companySlug, setCompanySlug] = useState('');
  const [brandStepDone, setBrandStepDone] = useState(false);
  const [error, setError] = useState('');

  const placeholder = useCyclePlaceholder(BRAND_NAME_PLACEHOLDERS);

  useEffect(() => {
    const trimmedEmail = email.trim();
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) { setEmailExists(false); return; }
    const timer = setTimeout(async () => {
      try {
        setCheckingEmail(true);
        const result = await api.signupAvailability({ email: trimmedEmail });
        setEmailExists(result.email_exists);
      } catch { setEmailExists(false); } finally { setCheckingEmail(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [email]);

  useEffect(() => {
    const trimmedCompany = company.trim();
    if (trimmedCompany.length < 2) { setCompanyAvailable(false); setCompanySlug(''); return; }
    const timer = setTimeout(async () => {
      try {
        setCheckingCompany(true);
        const result = await api.signupAvailability({ company: trimmedCompany });
        setCompanyAvailable(result.company_available);
        setCompanySlug(result.company_slug);
      } catch { setCompanyAvailable(false); setCompanySlug(''); } finally { setCheckingCompany(false); }
    }, 280);
    return () => clearTimeout(timer);
  }, [company]);

  const canContinueBrand = useMemo(
    () => company.trim().length >= 2 && companyAvailable && !checkingCompany,
    [company, companyAvailable, checkingCompany]
  );

  const emailFormatValid = /\S+@\S+\.\S+/.test(email);
  const pwHas8 = password.length >= 8;
  const pwHasLetter = /[a-zA-Z]/.test(password);
  const pwHasNumber = /[0-9]/.test(password);
  const passwordValid = pwHas8 && pwHasLetter && pwHasNumber;

  const canSubmit =
    name.trim().length >= 2 &&
    company.trim().length >= 2 &&
    emailFormatValid &&
    passwordValid &&
    !emailExists &&
    companyAvailable;

  function handleContinueBrand() {
    if (!canContinueBrand) return;
    setBrandStepDone(true);
    setError('');
  }

  async function handleSignup(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      await api.signup({ name: name.trim(), company: company.trim(), email: email.trim(), password, plan: 'starter' });
      navigate(`/email-verification-pending?email=${encodeURIComponent(email.trim())}`, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo crear la cuenta.';
      setError(message);
      showError('Alta', message);
    } finally {
      setLoading(false);
    }
  }

  const companyDefaultBorder =
    company.trim().length > 1 && !companyAvailable && !checkingCompany ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.14)';
  const emailDefaultBorder =
    emailTouched && (!emailFormatValid || emailExists)
      ? 'rgba(239,68,68,0.35)'
      : emailTouched && emailFormatValid && !emailExists && !checkingEmail
      ? 'rgba(16,185,129,0.40)'
      : 'rgba(255,255,255,0.14)';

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
              {brandStepDone ? 'Crea tu acceso' : 'Elige el nombre de tu marca'}
            </h2>
            <p className="mt-1 text-sm text-white/45">
              {brandStepDone ? 'Un último paso y ya estás dentro.' : 'Comprobamos disponibilidad antes de registrarte.'}
            </p>
            <div className="mt-3 flex justify-center">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold"
                style={{ background: 'rgba(124,58,237,0.16)', border: '1px solid rgba(167,139,250,0.3)', color: '#c4b5fd' }}
              >
                <Sparkles size={13} /> 7 días gratis · sin tarjeta
              </span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSignup}>
            {!brandStepDone ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">
                    Nombre de tu marca
                  </label>
                  <div
                    className="flex items-center gap-2 rounded-full px-4 py-3"
                    style={{ ...INPUT_DARK, borderColor: companyDefaultBorder }}
                  >
                    <Building2 size={15} className="shrink-0 text-white/35" />
                    <input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={placeholder}
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                      onFocus={focusRing}
                      onBlur={blurRing(companyDefaultBorder)}
                    />
                  </div>
                </div>

                <div className="rounded-2xl px-4 py-3.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                    Tu URL pública
                  </p>
                  <p className="mt-1.5 text-[13px] font-semibold text-white">
                    {companySlug ? `zelora.app/${companySlug}` : 'Escribe un nombre para generar tu URL'}
                  </p>
                  <div className="mt-2 flex min-h-[26px] items-center gap-2">
                    {checkingCompany ? (
                      <span className="text-xs text-white/40">Revisando...</span>
                    ) : null}
                    {!checkingCompany && company.trim().length > 1 && companyAvailable ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)' }}
                      >
                        <CheckCircle2 size={11} /> Disponible
                      </span>
                    ) : null}
                    {!checkingCompany && company.trim().length > 1 && !companyAvailable ? (
                      <span
                        className="rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}
                      >
                        No disponible
                      </span>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleContinueBrand}
                  disabled={!canContinueBrand}
                  className="zl-btn mt-1 flex w-full items-center justify-center rounded-full py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                >
                  Continuar con esta marca
                </button>
              </>
            ) : (
              <>
                <div
                  className="flex items-center justify-between rounded-2xl px-4 py-3"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Marca</p>
                    <p className="mt-0.5 truncate text-[13px] font-semibold text-white">{company}</p>
                    <p className="text-[11px] text-white/45">zelora.app/{companySlug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBrandStepDone(false)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/70 transition hover:bg-white/[0.09] hover:text-white"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)' }}
                  >
                    <ArrowLeft size={11} /> Cambiar
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">Tu nombre</label>
                  <div className="flex items-center gap-2 rounded-full px-4 py-3" style={INPUT_DARK}>
                    <User size={15} className="shrink-0 text-white/35" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej: Laura Gómez"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                      onFocus={focusRing}
                      onBlur={blurRing('rgba(255,255,255,0.14)')}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">Email</label>
                  <div
                    className="flex items-center gap-2 rounded-full px-4 py-3"
                    style={{ ...INPUT_DARK, borderColor: emailDefaultBorder }}
                  >
                    <Mail size={15} className="shrink-0 text-white/35" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={(e) => { setEmailTouched(true); blurRing(emailDefaultBorder)(e); }}
                      onFocus={focusRing}
                      placeholder="nombre@empresa.com"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                    />
                    {emailTouched && emailFormatValid && !emailExists && !checkingEmail ? (
                      <CheckCircle2 size={15} className="shrink-0" style={{ color: '#34d399' }} />
                    ) : null}
                  </div>
                  <div className="mt-1 min-h-[16px] text-xs">
                    {checkingEmail ? (
                      <p className="text-white/40">Revisando...</p>
                    ) : emailTouched && !emailFormatValid ? (
                      <p className="text-red-300">Ingresa un email válido.</p>
                    ) : emailTouched && emailFormatValid && emailExists ? (
                      <p className="text-red-300">Este email ya tiene una cuenta.</p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/55">Contraseña</label>
                  <div className="flex items-center gap-2 rounded-full px-4 py-3" style={INPUT_DARK}>
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="shrink-0 text-white/35 transition hover:text-white/60"
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={(e) => { setPasswordTouched(true); blurRing('rgba(255,255,255,0.14)')(e); }}
                      onFocus={focusRing}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                    />
                  </div>
                  {(passwordTouched || password.length > 0) ? (
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                      <PasswordRequirement met={pwHas8} label="8 caracteres" />
                      <PasswordRequirement met={pwHasLetter} label="Una letra" />
                      <PasswordRequirement met={pwHasNumber} label="Un número" />
                    </div>
                  ) : null}
                </div>
              </>
            )}

            {error ? (
              <div
                className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}
              >
                <p className="text-xs font-medium text-red-300">{error}</p>
              </div>
            ) : null}

            {brandStepDone ? (
              <>
                <button
                  type="submit"
                  disabled={!canSubmit || loading}
                  className="zl-btn mt-1 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  style={{ background: GRADIENT, boxShadow: '0 8px 28px rgba(124,58,237,0.4)' }}
                >
                  {loading ? <Loader2 size={15} className="animate-spin" /> : null}
                  Empezar mis 7 días gratis
                </button>
                <p className="mt-2.5 text-center text-[11.5px] text-white/40">
                  Sin tarjeta · Cancela cuando quieras
                </p>
              </>
            ) : null}
          </form>

          <p className="mt-5 text-center text-sm text-white/40">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-semibold text-white hover:opacity-80">
              Inicia sesión
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
