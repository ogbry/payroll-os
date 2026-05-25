'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';

type Step = 'company' | 'admin' | 'done';

const DOT_GRID: React.CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
};

// ─── Left panel preview changes per step ────────────────────────────────────
const STEP_COPY = {
  company: {
    headline: 'Your company,\nyour rules.',
    sub: 'Every setting — work hours, overtime rate, leave policies — is fully configurable for your business.',
    items: ['Custom work schedule', 'Overtime & night differential rates', 'Leave policies per employment type'],
  },
  admin: {
    headline: 'Secure from\nday one.',
    sub: 'Role-based access ensures each team member sees exactly what they need — nothing more.',
    items: ['5 role levels: Super Admin → Employee', 'Per-company data isolation', 'Audit trail on all actions'],
  },
  done: {
    headline: "You're all\nset up.",
    sub: 'Your dashboard is ready. Add employees, configure your settings, and run your first payroll.',
    items: [],
  },
};

function StepDot({ active, done }: { active: boolean; done: boolean }) {
  if (done) return (
    <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
      <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
      </svg>
    </div>
  );
  if (active) return (
    <div className="w-8 h-8 rounded-full bg-brand-red/20 border border-brand-red/60 flex items-center justify-center glow-red">
      <div className="w-2.5 h-2.5 rounded-full bg-brand-red" />
    </div>
  );
  return (
    <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center">
      <div className="w-2 h-2 rounded-full bg-white/15" />
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('company');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [form, setForm] = useState({
    companyName: '', companySlug: '',
    adminFirstName: '', adminLastName: '',
    adminEmail: '', adminPassword: '', adminPasswordConfirm: '',
  });

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'companyName'
        ? { companySlug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
        : {}),
    }));
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName || !form.companySlug) return;
    setStep('admin');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.adminPassword !== form.adminPasswordConfirm) { setError('Passwords do not match.'); return; }
    if (form.adminPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setIsLoading(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: form.companyName, companySlug: form.companySlug,
          adminFirstName: form.adminFirstName, adminLastName: form.adminLastName,
          adminEmail: form.adminEmail, adminPassword: form.adminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Registration failed. Please try again.'); setIsLoading(false); return; }
      const result = await signIn('credentials', { email: form.adminEmail, password: form.adminPassword, redirect: false });
      if (result?.error) { router.push('/login'); return; }
      setStep('done');
      setTimeout(() => router.push('/dashboard'), 1800);
    } catch {
      setError('An unexpected error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  const copy = STEP_COPY[step];

  const inputCls = "w-full px-4 py-3 rounded-xl text-white placeholder-white/20 text-sm transition-all duration-200 outline-none";
  const inputStyle = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' };
  const focusInput = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.border = '1px solid rgba(237,27,36,0.6)';
    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(237,27,36,0.1)';
  };
  const blurInput = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.border = '1px solid rgba(255,255,255,0.09)';
    e.currentTarget.style.boxShadow = 'none';
  };

  return (
    <main className="min-h-screen flex" style={{ background: '#060610' }}>

      {/* ── Left brand panel ── */}
      <div className="hidden lg:flex lg:w-[48%] relative overflow-hidden flex-col justify-between p-12">
        {/* Aurora */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute top-[-5%] right-[-10%] w-[480px] h-[480px] rounded-full animate-aurora"
            style={{ background: 'radial-gradient(circle, rgba(237,27,36,0.2) 0%, transparent 65%)', filter: 'blur(80px)' }} />
          <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full animate-aurora"
            style={{ background: 'radial-gradient(circle, rgba(100,60,220,0.15) 0%, transparent 65%)', filter: 'blur(80px)', animationDelay: '7s' }} />
          <div className="absolute inset-0" style={DOT_GRID} />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center glow-red">
              <span className="text-white font-black">P</span>
            </div>
            <span className="text-white font-bold text-xl tracking-tight">PayrollOS</span>
          </Link>
        </div>

        {/* Dynamic copy */}
        <div className="relative z-10">
          <h2 className="text-4xl font-black text-white leading-tight mb-4" style={{ whiteSpace: 'pre-line' }}>
            {copy.headline.split('\n')[0]}<br />
            <span className="text-gradient-red">{copy.headline.split('\n')[1]}</span>
          </h2>
          <p className="text-white/45 text-base leading-relaxed mb-8 max-w-sm">{copy.sub}</p>
          {copy.items.length > 0 && (
            <ul className="space-y-3">
              {copy.items.map((item) => (
                <li key={item} className="flex items-center gap-3 text-white/55 text-sm">
                  <svg className="w-4 h-4 text-brand-red flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative z-10">
          <p className="text-white/20 text-xs">© 2026 PayrollOS · Open-source</p>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-y-auto"
        style={{ background: 'rgba(255,255,255,0.015)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>

        {/* Mobile logo */}
        <div className="lg:hidden mb-8">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center glow-red">
              <span className="text-white font-black">P</span>
            </div>
            <span className="text-white font-bold text-xl">PayrollOS</span>
          </Link>
        </div>

        <div className="w-full max-w-md">

          {/* Step progress */}
          {step !== 'done' && (
            <div className="flex items-center gap-3 mb-8">
              <StepDot active={step === 'company'} done={step === 'admin'} />
              <div className="flex-1 h-px" style={{ background: step === 'admin' ? 'rgba(237,27,36,0.4)' : 'rgba(255,255,255,0.07)' }} />
              <StepDot active={step === 'admin'} done={false} />
              <span className="text-white/25 text-xs ml-1">
                {step === 'company' ? 'Step 1 of 2 — Company' : 'Step 2 of 2 — Admin Account'}
              </span>
            </div>
          )}

          {/* Header */}
          <div className="mb-7">
            <h1 className="text-2xl font-black text-white mb-1.5">
              {step === 'company' && 'Set up your company'}
              {step === 'admin' && 'Create your admin account'}
              {step === 'done' && 'All done!'}
            </h1>
            <p className="text-white/40 text-sm">
              {step === 'company' && "Tell us about your company. You can change this later."}
              {step === 'admin' && "This will be the admin account for " + (form.companyName || "your company") + "."}
              {step === 'done' && "Taking you to your dashboard..."}
            </p>
          </div>

          {/* ── Step: done ── */}
          {step === 'done' && (
            <div className="flex flex-col items-center py-8 gap-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-white/50 text-sm">Redirecting to your dashboard...</p>
              <div className="w-48 h-1 rounded-full overflow-hidden bg-white/10">
                <div className="h-full bg-gradient-to-r from-brand-red to-orange-400 rounded-full animate-pulse" style={{ width: '70%' }} />
              </div>
            </div>
          )}

          {/* ── Step: company ── */}
          {step === 'company' && (
            <form onSubmit={handleNext} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/55 mb-2">Company name</label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={set('companyName')}
                  className={inputCls}
                  style={inputStyle}
                  onFocus={focusInput}
                  onBlur={blurInput}
                  placeholder="Acme Corporation"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/55 mb-2">Company slug</label>
                <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.09)' }}>
                  <span className="px-3 py-3 text-sm text-white/25 flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.03)', borderRight: '1px solid rgba(255,255,255,0.09)' }}>
                    payrollos.app/
                  </span>
                  <input
                    type="text"
                    value={form.companySlug}
                    onChange={set('companySlug')}
                    className="flex-1 px-3 py-3 text-sm text-white placeholder-white/20 outline-none"
                    style={{ background: 'rgba(255,255,255,0.05)' }}
                    placeholder="acme-corp"
                    pattern="[a-z0-9-]+"
                    required
                  />
                </div>
                <p className="text-white/25 text-xs mt-1.5">Lowercase letters, numbers, and hyphens only.</p>
              </div>
              <button type="submit" className="btn-glow w-full mt-2">Continue →</button>
            </form>
          )}

          {/* ── Step: admin ── */}
          {step === 'admin' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-white/55 mb-2">First name</label>
                  <input type="text" value={form.adminFirstName} onChange={set('adminFirstName')} className={inputCls} style={inputStyle} onFocus={focusInput} onBlur={blurInput} placeholder="Maria" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/55 mb-2">Last name</label>
                  <input type="text" value={form.adminLastName} onChange={set('adminLastName')} className={inputCls} style={inputStyle} onFocus={focusInput} onBlur={blurInput} placeholder="Santos" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/55 mb-2">Work email</label>
                <input type="email" value={form.adminEmail} onChange={set('adminEmail')} className={inputCls} style={inputStyle} onFocus={focusInput} onBlur={blurInput} placeholder="maria@acme.com" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/55 mb-2">Password</label>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} value={form.adminPassword} onChange={set('adminPassword')} className={`${inputCls} pr-12`} style={inputStyle} onFocus={focusInput} onBlur={blurInput} placeholder="Min. 8 characters" minLength={8} required />
                  <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                    {showPw
                      ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                      : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    }
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/55 mb-2">Confirm password</label>
                <input type="password" value={form.adminPasswordConfirm} onChange={set('adminPasswordConfirm')} className={inputCls} style={inputStyle} onFocus={focusInput} onBlur={blurInput} placeholder="••••••••" required />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setStep('company')} className="btn-ghost-dark flex-1">← Back</button>
                <button type="submit" disabled={isLoading} className="btn-glow flex-1 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                  {isLoading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Creating...
                    </>
                  ) : 'Create account'}
                </button>
              </div>
            </form>
          )}

          {step !== 'done' && (
            <p className="text-center text-sm text-white/30 mt-6">
              Already have an account?{' '}
              <Link href="/login" className="text-brand-red hover:text-brand-red-light font-semibold transition-colors">Sign in</Link>
            </p>
          )}

          <div className="mt-6 pt-5 border-t border-white/[0.05] text-center">
            <Link href="/" className="text-xs text-white/20 hover:text-white/50 transition-colors">← Back to homepage</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
