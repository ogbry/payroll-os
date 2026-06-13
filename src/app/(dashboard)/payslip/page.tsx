'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import type { PayrollPeriod, PayrollRecord } from '@/types';

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS_BADGE: Record<string, string> = {
  draft:      'bg-gray-500/20 text-gray-400',
  processing: 'bg-amber-500/20 text-amber-500',
  finalized:  'bg-blue-500/20 text-blue-400',
  paid:       'bg-emerald-500/20 text-emerald-500',
};
const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', processing: 'Processing', finalized: 'Finalized', paid: 'Paid',
};

type MyRecord = PayrollRecord & { period: PayrollPeriod };

export default function PayslipPage() {
  const { data: session } = useSession();
  const [records, setRecords] = useState<MyRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<MyRecord | null>(null);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    const res = await fetch('/api/payroll/me');
    const data = await res.json();
    const r = data.records ?? [];
    setRecords(r);
    setTotal(data.total ?? 0);
    if (r.length > 0 && !selected) setSelected(r[0]);
    setIsLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const DeductionRow = ({ label, value, highlight }: { label: string; value: number; highlight?: string }) => (
    value > 0 ? (
      <div className="flex items-center justify-between py-2 border-b border-border/40">
        <span className="text-sm text-foreground-muted">{label}</span>
        <span className={`text-sm font-medium ${highlight ?? 'text-red-400'}`}>{peso(value)}</span>
      </div>
    ) : null
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">My Payslip</h2>
        <p className="text-foreground-muted">View your earnings and deductions per pay period</p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Period list — hidden when printing */}
        <div className="lg:col-span-2 no-print">
          <div className="card">
            <h3 className="text-sm font-semibold text-foreground-muted uppercase tracking-wide mb-3">
              Pay Periods ({total})
            </h3>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-lg bg-background-secondary animate-pulse" />
                ))}
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-10">
                <svg className="w-10 h-10 mx-auto mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-foreground-muted text-sm">No payslips available yet.</p>
                <p className="text-foreground-muted text-xs mt-1">Your payslip will appear here once payroll is computed.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {records.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelected(r)}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      selected?.id === r.id
                        ? 'border-brand-red bg-brand-red/5'
                        : 'border-border hover:border-brand-red/50 hover:bg-background-secondary'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-foreground text-sm">{r.period.label ?? 'Pay Period'}</span>
                      <span className={`badge text-xs ${STATUS_BADGE[r.period.status]}`}>
                        {STATUS_LABEL[r.period.status]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-foreground-muted">
                        {new Date(r.period.startDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                        {' — '}
                        {new Date(r.period.endDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <p className="text-xs font-semibold text-emerald-500">{peso(r.netPay)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Payslip detail */}
        <div className="lg:col-span-3">
          {!selected ? (
            <div className="card flex items-center justify-center h-64 text-foreground-muted">
              <div className="text-center">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>Select a pay period to view your payslip</p>
              </div>
            </div>
          ) : (
            <div id="payslip-print-area" className="space-y-4">
              {/* Header card */}
              <div className="card">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-foreground text-lg">{selected.period.label ?? 'Pay Period'}</h3>
                    <p className="text-sm text-foreground-muted mt-0.5">
                      {new Date(selected.period.startDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric' })}
                      {' — '}
                      {new Date(selected.period.endDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`badge text-xs ${STATUS_BADGE[selected.period.status]}`}>
                        {STATUS_LABEL[selected.period.status]}
                      </span>
                      {selected.period.status !== 'paid' && (
                        <span className="text-xs text-amber-500">⚠ Pending finalization</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="text-right">
                      <p className="text-xs text-foreground-muted">Employee</p>
                      <p className="font-semibold text-foreground">{session?.user?.name}</p>
                      <p className="text-xs text-foreground-muted font-mono">{session?.user?.employeeId}</p>
                    </div>
                    <button
                      onClick={() => window.print()}
                      className="no-print p-2 rounded-xl transition-all duration-200 flex-shrink-0"
                      title="Print payslip"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(200,200,225,0.6)' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = 'rgba(255,255,255,0.9)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(200,200,225,0.6)'; }}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Net pay highlight */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-brand-blue/10 border border-emerald-500/20">
                  <p className="text-sm text-foreground-muted mb-1">Net Pay</p>
                  <p className="text-3xl font-black text-emerald-500">{peso(selected.netPay)}</p>
                </div>
              </div>

              {/* Earnings & Deductions */}
              <div className="grid md:grid-cols-2 gap-4">
                {/* Earnings */}
                <div className="card">
                  <h4 className="text-sm font-semibold text-foreground-muted uppercase tracking-wide mb-3">Earnings</h4>
                  <div className="space-y-0">
                    <div className="flex items-center justify-between py-2 border-b border-border/40">
                      <span className="text-sm text-foreground-muted">Days Worked</span>
                      <span className="text-sm font-medium text-foreground">{selected.daysWorked} day{selected.daysWorked !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-border/40">
                      <span className="text-sm text-foreground-muted">Base Pay</span>
                      <span className="text-sm font-medium text-foreground">{peso(selected.basePay)}</span>
                    </div>
                    {selected.overtimePay > 0 && (
                      <div className="flex items-center justify-between py-2 border-b border-border/40">
                        <span className="text-sm text-foreground-muted">Overtime Pay</span>
                        <span className="text-sm font-medium text-foreground">{peso(selected.overtimePay)}</span>
                      </div>
                    )}
                    {selected.nightDifferential > 0 && (
                      <div className="flex items-center justify-between py-2 border-b border-border/40">
                        <span className="text-sm text-foreground-muted">Night Differential</span>
                        <span className="text-sm font-medium text-foreground">{peso(selected.nightDifferential)}</span>
                      </div>
                    )}
                    {selected.allowances > 0 && (
                      <div className="flex items-center justify-between py-2 border-b border-border/40">
                        <span className="text-sm text-foreground-muted">Allowances</span>
                        <span className="text-sm font-medium text-foreground">{peso(selected.allowances)}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-3 mt-1">
                    <span className="text-sm font-semibold text-foreground">Gross Pay</span>
                    <span className="text-sm font-bold text-foreground">{peso(selected.grossPay)}</span>
                  </div>
                </div>

                {/* Deductions */}
                <div className="card">
                  <h4 className="text-sm font-semibold text-foreground-muted uppercase tracking-wide mb-3">Deductions</h4>
                  <div className="space-y-0">
                    <DeductionRow label="SSS" value={selected.sssDeduction} />
                    <DeductionRow label="PhilHealth" value={selected.philhealthDeduction} />
                    <DeductionRow label="Pag-IBIG" value={selected.pagibigDeduction} />
                    <DeductionRow label="Income Tax (BIR)" value={selected.taxDeduction} />
                    <DeductionRow label="Salary Loan" value={selected.loanDeductions} />
                    <DeductionRow label="Cash Advance" value={selected.cashAdvanceDeductions} />
                    {selected.totalDeductions === 0 && (
                      <p className="text-sm text-foreground-muted py-2">No deductions this period.</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-3 mt-1">
                    <span className="text-sm font-semibold text-foreground">Total Deductions</span>
                    <span className="text-sm font-bold text-red-400">{peso(selected.totalDeductions)}</span>
                  </div>
                </div>
              </div>

              {/* Summary footer */}
              <div className="card">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-foreground-muted mb-1">Gross Pay</p>
                    <p className="font-bold text-foreground">{peso(selected.grossPay)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-foreground-muted mb-1">Total Deductions</p>
                    <p className="font-bold text-red-400">{peso(selected.totalDeductions)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-foreground-muted mb-1">Net Pay</p>
                    <p className="font-bold text-emerald-500">{peso(selected.netPay)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
