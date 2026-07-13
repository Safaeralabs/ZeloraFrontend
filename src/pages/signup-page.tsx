import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, CheckCircle2, Eye, EyeOff, Loader2, Mail, MessageSquare, User } from 'lucide-react';
import { api } from '../services/api';
import { useNotification } from '../contexts/NotificationContext';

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
    if (!trimmedEmail) { setEmailExists(false); return; }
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
      navigate(`/email-verification-pending?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo crear la cuenta.';
      setError(message);
      showError('Alta', message);
    } finally {
      setLoading(false);
    }
  }

  const companyBg = company.trim().length > 1 && !companyAvailable && !checkingCompany ? 'rgba(239,68,68,0.10)' : 'rgba(255,255,255,0.07)';
  const companyBorder = company.trim().length > 1 && !companyAvailable && !checkingCompany ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.12)';
  const emailBg = emailTouched && (!emailFormatValid || emailExists) ? 'rgba(239,68,68,0.10)' : 'rgba(255,255,255,0.07)';
  const emailBorder = emailTouched && (!emailFormatValid || emailExists)
    ? 'rgba(239,68,68,0.35)'
    : emailTouched && emailFormatValid && !emailExists && !checkingEmail
    ? 'rgba(16,185,129,0.40)'
    : 'rgba(255,255,255,0.12)';

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-12"
      style={{
        background: '#17103a',
        backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.10) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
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
              {brandStepDone ? 'Crea tu acceso' : 'Elige el nombre de tu marca'}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {brandStepDone ? 'Un último paso y ya estás dentro.' : 'Comprobamos disponibilidad antes de registrarte.'}
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSignup}>
            {!brandStepDone ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>
                    Nombre de tu marca
                  </label>
                  <div
                    className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                    style={{ background: companyBg, border: `1px solid ${companyBorder}` }}
                  >
                    <Building2 size={15} style={{ color: 'rgba(255,255,255,0.35)', flexShrink: 0 }} />
                    <input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={placeholder}
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                    />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3.5"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'rgba(255,255,255,0.40)' }}>
                    Tu URL pública
                  </p>
                  <p className="mt-1.5 text-[13px] font-semibold text-white">
                    {companySlug ? `zelora.app/${companySlug}` : 'Escribe un nombre para generar tu URL'}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    {checkingCompany ? (
                      <span className="text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>Revisando...</span>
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
                  className="mt-1 flex w-full items-center justify-center rounded-full py-3 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  style={{ background: '#7c3aed' }}
                >
                  Continuar con esta marca
                </button>
              </>
            ) : (
              <>
                <div
                  className="flex items-center justify-between rounded-2xl px-4 py-3"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'rgba(255,255,255,0.40)' }}>Marca</p>
                    <p className="mt-0.5 truncate text-[13px] font-semibold text-white">{company}</p>
                    <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.45)' }}>zelora.app/{companySlug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBrandStepDone(false)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition"
                    style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.70)' }}
                  >
                    <ArrowLeft size={11} /> Cambiar
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>Tu nombre</label>
                  <div
                    className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                    style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                  >
                    <User size={15} style={{ color: 'rgba(255,255,255,0.35)', flexShrink: 0 }} />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej: Laura Gómez"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>Email</label>
                  <div
                    className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                    style={{ background: emailBg, border: `1px solid ${emailBorder}` }}
                  >
                    <Mail size={15} style={{ color: 'rgba(255,255,255,0.35)', flexShrink: 0 }} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      placeholder="nombre@empresa.com"
                      className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-white/30"
                    />
                    {emailTouched && emailFormatValid && !emailExists && !checkingEmail ? (
                      <CheckCircle2 size={15} className="shrink-0" style={{ color: '#34d399' }} />
                    ) : null}
                  </div>
                  {checkingEmail ? <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>Revisando...</p> : null}
                  {emailTouched && !emailFormatValid ? <p className="mt-1 text-xs text-red-300">Ingresa un email válido.</p> : null}
                  {emailTouched && emailFormatValid && emailExists ? <p className="mt-1 text-xs text-red-300">Este email ya tiene una cuenta.</p> : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>Contraseña</label>
                  <div
                    className="flex items-center gap-2 rounded-2xl px-3 py-2.5"
                    style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="shrink-0 transition"
                      style={{ color: 'rgba(255,255,255,0.35)' }}
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setPasswordTouched(true)}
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
              <button
                type="submit"
                disabled={!canSubmit || loading}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                style={{ background: '#7c3aed' }}
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : null}
                Crear cuenta y entrar
              </button>
            ) : null}
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'rgba(255,255,255,0.40)' }}>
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
