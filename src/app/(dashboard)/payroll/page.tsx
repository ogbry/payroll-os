'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '@/lib/toast';
import type { PayrollPeriod, PayrollRecord } from '@/types';

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-gray-500/20 text-gray-400',
  processing: 'bg-amber-500/20 text-amber-500',
  finalized: 'bg-blue-500/20 text-blue-400',
  paid: 'bg-emerald-500/20 text-emerald-500',
};

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  processing: 'Processing',
  finalized: 'Finalized',
  paid: 'Paid',
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PayrollPage() {
  const { toast } = useToast();

  const [periods, setPeriods] = useState<(PayrollPeriod & { _count?: { records: number } })[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<(PayrollPeriod & { records: PayrollRecord[] }) | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isComputing, setIsComputing] = useState(false);

  // Create period form
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ startDate: '', endDate: '', label: '' });
  const [isCreating, setIsCreating] = useState(false);

  const fetchPeriods = useCallback(async () => {
    setIsLoading(true);
    const res = await fetch('/api/payroll');
    const data = await res.json();
    setPeriods(data.periods ?? []);
    setTotal(data.total ?? 0);
    setIsLoading(false);
  }, []);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);

  const openPeriod = async (id: string) => {
    setIsDetailLoading(true);
    const res = await fetch(`/api/payroll/${id}`);
    const data = await res.json();
    setSelectedPeriod(data);
    setIsDetailLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to create period.', 'error'); return; }
      toast('Pay period created.', 'success');
      setIsCreateOpen(false);
      setCreateForm({ startDate: '', endDate: '', label: '' });
      fetchPeriods();
    } catch { toast('Network error.', 'error'); }
    finally { setIsCreating(false); }
  };

  const handleCompute = async (id: string) => {
    setIsComputing(true);
    try {
      const res = await fetch(`/api/payroll/${id}/compute`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Computation failed.', 'error'); return; }
      toast(`Payroll computed for ${data.computed} employees.`, 'success');
      await openPeriod(id);
      fetchPeriods();
    } catch { toast('Network error.', 'error'); }
    finally { setIsComputing(false); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const res = await fetch(`/api/payroll/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) { toast(data.error ?? 'Failed to update status.', 'error'); return; }
    toast(`Period marked as ${status}.`, 'success');
    setSelectedPeriod((prev) => prev ? { ...prev, status: status as any } : prev);
    fetchPeriods();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/payroll/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) { toast(data.error ?? 'Failed to delete period.', 'error'); return; }
    toast('Period deleted.', 'info');
    setSelectedPeriod(null);
    fetchPeriods();
  };

  const periodTotals = selectedPeriod?.records?.reduce(
    (acc, r) => ({
      grossPay: acc.grossPay + r.grossPay,
      totalDeductions: acc.totalDeductions + r.totalDeductions,
      netPay: acc.netPay + r.netPay,
    }),
    { grossPay: 0, totalDeductions: 0, netPay: 0 }
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Payroll</h2>
          <p className="text-foreground-muted">Manage pay periods and compute employee payroll</p>
        </div>
        <button onClick={() => setIsCreateOpen(true)} className="btn-primary flex items-center gap-2 w-fit">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          New Pay Period
        </button>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Period list */}
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-sm font-semibold text-foreground-muted uppercase tracking-wide mb-3">Pay Periods ({total})</h3>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-lg bg-background-secondary animate-pulse" />)}</div>
            ) : periods.length === 0 ? (
              <p className="text-center text-foreground-muted py-8">No pay periods yet. Create one to get started.</p>
            ) : (
              <div className="space-y-2">
                {periods.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => openPeriod(p.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${selectedPeriod?.id === p.id ? 'border-brand-red bg-brand-red/5' : 'border-border hover:border-brand-red/50 hover:bg-background-secondary'}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-foreground text-sm">{p.label}</span>
                      <span className={`badge text-xs ${STATUS_BADGE[p.status]}`}>{STATUS_LABEL[p.status]}</span>
                    </div>
                    <p className="text-xs text-foreground-muted">
                      {new Date(p.startDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} — {new Date(p.endDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' · '}{(p as any)._count?.records ?? 0} records
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Period detail */}
        <div className="lg:col-span-3">
          {!selectedPeriod ? (
            <div className="card flex items-center justify-center h-64 text-foreground-muted">
              <div className="text-center">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                <p>Select a pay period to view details</p>
              </div>
            </div>
          ) : isDetailLoading ? (
            <div className="card"><div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 rounded-lg bg-background-secondary animate-pulse" />)}</div></div>
          ) : (
            <div className="space-y-4">
              {/* Period header + actions */}
              <div className="card">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-foreground">{selectedPeriod.label}</h3>
                    <p className="text-sm text-foreground-muted">
                      {new Date(selectedPeriod.startDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric' })} — {new Date(selectedPeriod.endDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    <span className={`badge text-xs mt-1 ${STATUS_BADGE[selectedPeriod.status]}`}>{STATUS_LABEL[selectedPeriod.status]}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {(selectedPeriod.status === 'draft' || selectedPeriod.status === 'processing') && (
                      <button onClick={() => handleCompute(selectedPeriod.id)} disabled={isComputing} className={`btn-primary text-sm ${isComputing ? 'opacity-60 cursor-not-allowed' : ''}`}>
                        {isComputing ? 'Computing...' : 'Compute Payroll'}
                      </button>
                    )}
                    {selectedPeriod.status === 'processing' && (
                      <button onClick={() => handleStatusChange(selectedPeriod.id, 'finalized')} className="px-3 py-1.5 rounded-lg text-sm bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors">Finalize</button>
                    )}
                    {selectedPeriod.status === 'finalized' && (
                      <button onClick={() => handleStatusChange(selectedPeriod.id, 'paid')} className="px-3 py-1.5 rounded-lg text-sm bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors">Mark Paid</button>
                    )}
                    {selectedPeriod.status === 'draft' && (
                      <button onClick={() => handleDelete(selectedPeriod.id)} className="px-3 py-1.5 rounded-lg text-sm bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">Delete</button>
                    )}
                  </div>
                </div>

                {/* Summary totals */}
                {selectedPeriod.records && selectedPeriod.records.length > 0 && periodTotals && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-border">
                    <div className="p-3 rounded-lg bg-background-secondary">
                      <p className="text-xs text-foreground-muted">Gross Pay</p>
                      <p className="font-bold text-foreground">{peso(periodTotals.grossPay)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background-secondary">
                      <p className="text-xs text-foreground-muted">Deductions</p>
                      <p className="font-bold text-red-400">{peso(periodTotals.totalDeductions)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background-secondary">
                      <p className="text-xs text-foreground-muted">Net Pay</p>
                      <p className="font-bold text-emerald-500">{peso(periodTotals.netPay)}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Records table */}
              <div className="card overflow-x-auto">
                {!selectedPeriod.records || selectedPeriod.records.length === 0 ? (
                  <p className="text-center text-foreground-muted py-8">No records yet. Click "Compute Payroll" to generate.</p>
                ) : (
                  <table className="w-full text-sm min-w-[420px]">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 text-foreground-muted font-medium">Employee</th>
                        <th className="text-right py-2 px-3 text-foreground-muted font-medium hidden sm:table-cell">Days</th>
                        <th className="text-right py-2 px-3 text-foreground-muted font-medium">Gross</th>
                        <th className="text-right py-2 px-3 text-foreground-muted font-medium hidden sm:table-cell">Deductions</th>
                        <th className="text-right py-2 px-3 text-foreground-muted font-medium">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPeriod.records.map((rec) => (
                        <tr key={rec.id} className="border-b border-border/50 hover:bg-background-secondary transition-colors">
                          <td className="py-2 px-3">
                            <p className="font-medium text-foreground">{rec.user?.firstName} {rec.user?.lastName}</p>
                            <p className="text-xs text-foreground-muted font-mono">{rec.user?.employeeId}</p>
                          </td>
                          <td className="py-2 px-3 text-right text-foreground hidden sm:table-cell">{rec.daysWorked}</td>
                          <td className="py-2 px-3 text-right text-foreground">{peso(rec.grossPay)}</td>
                          <td className="py-2 px-3 text-right text-red-400 hidden sm:table-cell">{peso(rec.totalDeductions)}</td>
                          <td className="py-2 px-3 text-right font-semibold text-emerald-500">{peso(rec.netPay)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Period Modal */}
      {isCreateOpen && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-md animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">New Pay Period</h3>
              <button onClick={() => setIsCreateOpen(false)} className="p-2 rounded-lg hover:bg-background-tertiary transition-colors">
                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Label (optional)</label>
                <input type="text" className="input" placeholder="e.g. May 1–15, 2025" value={createForm.label} onChange={(e) => setCreateForm({ ...createForm, label: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">Start Date</label>
                  <input type="date" className="input" value={createForm.startDate} onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">End Date</label>
                  <input type="date" className="input" value={createForm.endDate} onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })} required />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsCreateOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isCreating} className={`btn-primary flex-1 ${isCreating ? 'opacity-60 cursor-not-allowed' : ''}`}>
                  {isCreating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
