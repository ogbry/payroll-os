import Link from "next/link";

// ─── Dot grid background ────────────────────────────────────────────────────
const DOT_GRID: React.CSSProperties = {
  backgroundImage: "radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
};

// ─── Static dashboard preview (hero mockup) ─────────────────────────────────
function DashboardMockup() {
  return (
    <div className="relative w-full h-[480px] select-none pointer-events-none">
      {/* Main payroll card */}
      <div className="dark-glass-strong rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <span className="text-white/40 text-xs font-mono">May 1–15, 2026</span>
          <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full font-semibold border border-emerald-500/20">● Paid</span>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-5">
          {[
            { label: "Gross Pay", value: "₱284,500", color: "text-white" },
            { label: "Deductions", value: "₱42,130", color: "text-red-400" },
            { label: "Net Pay", value: "₱242,370", color: "text-emerald-400" },
          ].map((s) => (
            <div key={s.label} className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.06]">
              <p className="text-white/35 text-[10px] uppercase tracking-wider mb-1">{s.label}</p>
              <p className={`font-bold text-base ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {[
            { name: "M. Santos", role: "Branch Mgr", net: "₱18,450", color: "from-brand-red/60 to-purple-600/60" },
            { name: "J. dela Cruz", role: "Staff", net: "₱12,800", color: "from-brand-blue/60 to-cyan-600/60" },
            { name: "A. Reyes", role: "Supervisor", net: "₱15,200", color: "from-emerald-600/60 to-teal-600/60" },
          ].map((e) => (
            <div key={e.name} className="flex items-center justify-between py-1.5 border-b border-white/[0.05] last:border-0">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-xs font-bold`}>
                  {e.name[0]}
                </div>
                <div>
                  <p className="text-white/80 text-xs font-medium">{e.name}</p>
                  <p className="text-white/30 text-[10px]">{e.role}</p>
                </div>
              </div>
              <span className="text-white/70 text-xs font-semibold font-mono">{e.net}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Floating attendance card */}
      <div className="absolute -bottom-4 -right-8 w-52 dark-glass rounded-xl p-4 shadow-xl animate-float" style={{ animationDelay: "1.2s" }}>
        <p className="text-white/40 text-[10px] uppercase tracking-wider mb-2">Today's Attendance</p>
        <p className="text-white font-black text-3xl leading-none">47<span className="text-white/30 font-normal text-lg">/52</span></p>
        <p className="text-white/40 text-xs mt-0.5 mb-2.5">employees present</p>
        <div className="bg-white/10 rounded-full h-1">
          <div className="bg-emerald-400 h-1 rounded-full" style={{ width: "90%" }} />
        </div>
      </div>

      {/* Floating request notification */}
      <div className="absolute bottom-28 -left-8 w-48 dark-glass border !border-amber-500/25 rounded-xl p-3.5 shadow-xl animate-float" style={{ animationDelay: '0.6s' }}>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
          <span className="text-amber-400 text-xs font-semibold">3 Pending</span>
        </div>
        <p className="text-white/60 text-xs leading-relaxed">Overtime requests<br />awaiting approval</p>
      </div>

      {/* Tiny SSS deduction pill */}
      <div className="absolute -bottom-8 left-8 dark-glass rounded-lg px-3 py-2 flex items-center gap-2 animate-float" style={{ animationDelay: "2.5s" }}>
        <span className="w-2 h-2 rounded-full bg-brand-red" />
        <span className="text-white/60 text-[11px]">SSS · PhilHealth · Pag-IBIG auto-computed</span>
      </div>
    </div>
  );
}

// ─── Feature bento grid ──────────────────────────────────────────────────────
const BENTO = [
  {
    span: "lg:col-span-2",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
    color: "from-brand-red/20 to-orange-500/10",
    accent: "text-brand-red",
    title: "Philippine Payroll Engine",
    desc: "SSS, PhilHealth, Pag-IBIG, and BIR TRAIN Law tax brackets auto-computed every pay run. Semi-monthly or monthly.",
    extra: (
      <div className="mt-4 grid grid-cols-4 gap-2">
        {["SSS", "PhilHealth", "Pag-IBIG", "BIR Tax"].map((d) => (
          <div key={d} className="bg-white/[0.04] rounded-lg p-2 text-center">
            <span className="text-white/50 text-[10px]">{d}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    span: "lg:col-span-1",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: "from-blue-500/20 to-cyan-500/10",
    accent: "text-blue-400",
    title: "Attendance Tracking",
    desc: "Biometric + manual time-in/out. Late detection, overtime, and daily summaries.",
  },
  {
    span: "lg:col-span-1",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    color: "from-purple-500/20 to-pink-500/10",
    accent: "text-purple-400",
    title: "Request Workflows",
    desc: "Overtime, cash advance, salary loans, bale, and leave — with full approval chains.",
  },
  {
    span: "lg:col-span-1",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    color: "from-emerald-500/20 to-teal-500/10",
    accent: "text-emerald-400",
    title: "Leave Management",
    desc: "Vacation and sick leave with auto-balance tracking per employment type.",
  },
  {
    span: "lg:col-span-2",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    color: "from-amber-500/20 to-yellow-500/10",
    accent: "text-amber-400",
    title: "Fully Configurable Per Company",
    desc: "Every rule is customizable: work hours, OT rates, grace periods, mandatory deductions, leave policies, biometric toggles — per company.",
    extra: (
      <div className="mt-4 flex flex-wrap gap-2">
        {["OT Rate 125%", "Grace 15min", "Semi-monthly", "Biometric OFF", "Manual Approval ON"].map((t) => (
          <span key={t} className="text-[11px] bg-white/[0.06] text-white/50 px-2.5 py-1 rounded-full border border-white/[0.08]">{t}</span>
        ))}
      </div>
    ),
  },
];

const ROLES = [
  { title: "Super Admin", color: "bg-purple-500/15 text-purple-300 border-purple-500/20", dot: "bg-purple-400", perms: ["Full system access", "All company data", "System config"] },
  { title: "Admin", color: "bg-red-500/15 text-red-300 border-red-500/20", dot: "bg-red-400", perms: ["Run payroll", "Approve requests", "Manage employees"] },
  { title: "Supervisor", color: "bg-blue-500/15 text-blue-300 border-blue-500/20", dot: "bg-blue-400", perms: ["Team attendance", "Approve OT", "Team reports"] },
  { title: "Employee", color: "bg-white/10 text-white/60 border-white/10", dot: "bg-white/40", perms: ["Self time-in/out", "File requests", "Own payslip"] },
];

// ─── Page ────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-hidden" style={{ background: "#060610" }}>

      {/* ── Ambient aurora background ── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute top-[-20%] left-[10%] w-[700px] h-[700px] rounded-full animate-aurora"
          style={{ background: "radial-gradient(circle, rgba(237,27,36,0.18) 0%, transparent 70%)", filter: "blur(80px)" }} />
        <div className="absolute top-[30%] right-[-10%] w-[500px] h-[500px] rounded-full animate-aurora"
          style={{ background: "radial-gradient(circle, rgba(0,102,204,0.14) 0%, transparent 70%)", filter: "blur(80px)", animationDelay: "5s" }} />
        <div className="absolute bottom-[-10%] left-[30%] w-[600px] h-[600px] rounded-full animate-aurora"
          style={{ background: "radial-gradient(circle, rgba(120,60,200,0.1) 0%, transparent 70%)", filter: "blur(100px)", animationDelay: "9s" }} />
      </div>

      {/* ── Dot grid overlay ── */}
      <div className="fixed inset-0 pointer-events-none" style={DOT_GRID} aria-hidden />

      {/* ── Nav ── */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-white/[0.06]"
        style={{ background: "rgba(6,6,16,0.7)", backdropFilter: "blur(24px)" }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center glow-red">
              <span className="text-white font-black text-sm">P</span>
            </div>
            <span className="font-bold text-white text-lg tracking-tight">PayrollOS</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {["Features", "Pricing", "Docs"].map((item) =>
              item === "Pricing" ? (
                <span key={item} aria-disabled="true" className="text-sm text-white/25 cursor-not-allowed select-none">{item}</span>
              ) : (
                <span key={item} className="text-sm text-white/50 hover:text-white/90 transition-colors cursor-pointer">{item}</span>
              )
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-white/60 hover:text-white transition-colors px-3 py-2">Sign in</Link>
            <Link href="/register" className="btn-glow text-sm !px-5 !py-2.5">Get started free</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative pt-36 pb-28 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left — text */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-red/30 bg-brand-red/10 text-brand-red text-xs font-semibold mb-8 uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
                Open-source · Philippine Payroll
              </div>
              <h1 className="text-6xl xl:text-7xl font-black leading-[1.02] mb-6 tracking-tight">
                <span className="text-gradient-white">Payroll &amp; HR,</span>
                <br />
                <span className="text-gradient-red">reimagined.</span>
              </h1>
              <p className="text-white/50 text-lg leading-relaxed mb-10 max-w-lg">
                Attendance, payroll computation, leave, requests, and employee management — all in one platform. Fully configurable for your company's rules.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/register" className="btn-glow text-center">
                  Start for free — no credit card
                </Link>
                <Link href="/login" className="btn-ghost-dark text-center">
                  Sign in to existing account →
                </Link>
              </div>
              <div className="flex items-center gap-6 mt-10">
                {[
                  { value: "500+", label: "Companies" },
                  { value: "10K+", label: "Pay runs" },
                  { value: "99.9%", label: "Uptime" },
                ].map((s) => (
                  <div key={s.label}>
                    <p className="text-white font-black text-xl">{s.value}</p>
                    <p className="text-white/35 text-xs uppercase tracking-wider">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — dashboard mockup */}
            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-red/10 to-brand-blue/10 rounded-3xl blur-3xl scale-95" />
              <div className="relative">
                <DashboardMockup />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bento Features ── */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-brand-red text-xs font-semibold uppercase tracking-[0.2em] mb-3">What's inside</p>
            <h2 className="text-4xl font-black text-white mb-4">Everything you need.</h2>
            <p className="text-white/40 text-lg">One platform. Every company, every workflow.</p>
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            {BENTO.map((f) => (
              <div
                key={f.title}
                className={`${f.span} dark-glass rounded-2xl p-6 group hover:bg-white/[0.07] transition-all duration-300 hover:-translate-y-1`}
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 ${f.accent}`}>
                  {f.icon}
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-white/45 text-sm leading-relaxed">{f.desc}</p>
                {f.extra}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Roles ── */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-brand-red text-xs font-semibold uppercase tracking-[0.2em] mb-3">Access control</p>
            <h2 className="text-4xl font-black text-white mb-4">The right tools for every role.</h2>
            <p className="text-white/40">Role-based permissions out of the box.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ROLES.map((r) => (
              <div key={r.title} className="dark-glass rounded-2xl p-5 hover:bg-white/[0.07] transition-all duration-300 hover:-translate-y-1">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border mb-4 ${r.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${r.dot}`} />
                  {r.title}
                </span>
                <ul className="space-y-2">
                  {r.perms.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-white/45 text-sm">
                      <svg className="w-3.5 h-3.5 text-white/20 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-28 px-6 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[300px] rounded-full"
            style={{ background: "radial-gradient(ellipse, rgba(237,27,36,0.15) 0%, transparent 70%)", filter: "blur(60px)" }} />
        </div>
        <div className="relative max-w-3xl mx-auto text-center">
          <div className="dark-glass rounded-3xl p-12 border !border-white/[0.1]">
            <p className="text-brand-red text-xs font-semibold uppercase tracking-[0.2em] mb-4">Get started today</p>
            <h2 className="text-4xl font-black text-white mb-4">Ready to run payroll<br />the right way?</h2>
            <p className="text-white/40 mb-8">Register your company in under 2 minutes. No credit card required.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register" className="btn-glow">Create your free account →</Link>
              <Link href="/login" className="btn-ghost-dark">Already have an account</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/[0.06] py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center">
              <span className="text-white font-black text-xs">P</span>
            </div>
            <span className="text-white/60 font-semibold text-sm">PayrollOS</span>
          </div>
          <p className="text-white/25 text-sm">© 2026 PayrollOS · Open-source Payroll Management System</p>
          <div className="flex gap-5">
            {["Privacy", "Terms", "Docs"].map((l) => (
              <span key={l} className="text-white/30 text-sm hover:text-white/60 transition-colors cursor-pointer">{l}</span>
            ))}
          </div>
        </div>
      </footer>
    </main>
  );
}
