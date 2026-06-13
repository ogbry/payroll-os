'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';
import type { Request } from '@/types';

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-500/20 text-amber-500',
  approved: 'bg-emerald-500/20 text-emerald-500',
  rejected: 'bg-red-500/20 text-red-400',
};

const TYPE_LABEL: Record<string, string> = {
  leave_vacation: 'Vacation Leave',
  leave_sick: 'Sick Leave',
};

interface LeaveBalance {
  max: number;
  used: number;
  pending: number;
  remaining: number;
}

interface LeaveBalanceData {
  vacation: LeaveBalance;
  sick: LeaveBalance;
}

const PAGE_SIZE = 10;

export default function LeavePage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const role = session?.user?.role ?? '';
  const canManage = ['super_admin', 'admin', 'supervisor'].includes(role);

  const [balance, setBalance] = useState<LeaveBalanceData | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'leave_vacation' | 'leave_sick'>('all');

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({ type: 'leave_vacation', startDate: '', endDate: '', totalDays: '', reason: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBalance = useCallback(async () => {
    try {
      const res = await fetch('/api/leave');
      const data = await res.json();
      if (res.ok) setBalance(data);
    } catch { /* ignore */ }
  }, []);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const [vacRes, sickRes] = await Promise.all([
        fetch(`/api/requests?type=leave_vacation&page=${page}&limit=${PAGE_SIZE}`),
        fetch(`/api/requests?type=leave_sick&page=1&limit=100`),
      ]);
      const vacData = await vacRes.json();
      const sickData = await sickRes.json();

      if (activeTab === 'leave_vacation') {
        setRequests(vacData.requests ?? []);
        setTotal(vacData.total ?? 0);
      } else if (activeTab === 'leave_sick') {
        setRequests(sickData.requests ?? []);
        setTotal(sickData.total ?? 0);
      } else {
        const combined = [...(vacData.requests ?? []), ...(sickData.requests ?? [])].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setRequests(combined);
        setTotal((vacData.total ?? 0) + (sickData.total ?? 0));
      }
    } catch { toast('Failed to load leave requests.', 'error'); }
    finally { setIsLoading(false); }
  }, [page, activeTab, toast]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);
  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: form.type,
          data: {
            startDate: form.startDate,
            endDate: form.endDate,
            totalDays: Number(form.totalDays),
            reason: form.reason,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to submit request.', 'error'); return; }
      toast('Leave request submitted successfully.', 'success');
      setIsFormOpen(false);
      setForm({ type: 'leave_vacation', startDate: '', endDate: '', totalDays: '', reason: '' });
      fetchBalance();
      fetchRequests();
    } catch { toast('Network error.', 'error'); }
    finally { setIsSubmitting(false); }
  };

  const handleAction = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Action failed.', 'error'); return; }
      toast(`Request ${status}.`, 'success');
      fetchBalance();
      fetchRequests();
    } catch { toast('Network error.', 'error'); }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const BalanceCard = ({ label, bal, color }: { label: string; bal: LeaveBalance; color: string }) => (
    <div className="card">
      <p className="text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-3">{label}</p>
      <div className="flex items-end gap-2 mb-3">
        <span className={`text-3xl font-bold ${color}`}>{bal.remaining}</span>
        <span className="text-foreground-muted text-sm mb-1">/ {bal.max} days remaining</span>
      </div>
      <div className="w-full bg-background-tertiary rounded-full h-2 mb-3">
        <div
          className={`h-2 rounded-full transition-all ${color.replace('text-', 'bg-')}`}
          style={{ width: `${Math.min(100, bal.max > 0 ? (bal.used / bal.max) * 100 : 0)}%` }}
        />
      </div>
      <div className="flex gap-4 text-xs text-foreground-muted">
        <span>Used: <span className="text-foreground font-medium">{bal.used}</span></span>
        {bal.pending > 0 && <span>Pending: <span className="text-amber-500 font-medium">{bal.pending}</span></span>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Leave</h2>
          <p className="text-foreground-muted">Manage vacation and sick leave requests</p>
        </div>
        <button onClick={() => setIsFormOpen(true)} className="btn-primary flex items-center gap-2 w-fit">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          File Leave
        </button>
      </div>

      {/* Balance cards — only for employees (not managers viewing others) */}
      {!canManage && balance && (
        <div className="grid md:grid-cols-2 gap-4">
          <BalanceCard label="Vacation Leave" bal={balance.vacation} color="text-blue-400" />
          <BalanceCard label="Sick Leave" bal={balance.sick} color="text-emerald-500" />
        </div>
      )}

      {/* Request list */}
      <div className="card">
        {/* Tabs */}
        <div className="flex gap-1 mb-4 border-b border-border">
          {(['all', 'leave_vacation', 'leave_sick'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setPage(1); }}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === tab ? 'border-brand-red text-brand-red' : 'border-transparent text-foreground-muted hover:text-foreground'}`}
            >
              {tab === 'all' ? 'All' : TYPE_LABEL[tab]}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-lg bg-background-secondary animate-pulse" />)}</div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 text-foreground-muted">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <p>No leave requests found.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map((req) => {
              const d = req.data as any;
              return (
                <div key={req.id} className="p-4 rounded-xl border border-border hover:border-border/80 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-foreground">{TYPE_LABEL[req.type] ?? req.type}</span>
                        <span className={`badge text-xs ${STATUS_BADGE[req.status]}`}>{req.status}</span>
                      </div>
                      {canManage && req.user && (
                        <p className="text-xs text-foreground-muted mb-1">
                          {req.user.firstName} {req.user.lastName} · <span className="font-mono">{req.user.employeeId}</span>
                        </p>
                      )}
                      <p className="text-sm text-foreground-muted">
                        {d.startDate && d.endDate ? `${d.startDate} — ${d.endDate}` : ''}
                        {d.totalDays ? ` · ${d.totalDays} day(s)` : ''}
                      </p>
                      {d.reason && <p className="text-sm text-foreground mt-1 italic">"{d.reason}"</p>}
                    </div>
                    {canManage && req.status === 'pending' && (
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => handleAction(req.id, 'approved')} className="px-3 py-1.5 rounded-lg text-xs bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors font-medium">Approve</button>
                        <button onClick={() => handleAction(req.id, 'rejected')} className="px-3 py-1.5 rounded-lg text-xs bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors font-medium">Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
            <p className="text-sm text-foreground-muted">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 rounded-lg text-sm border border-border hover:bg-background-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Previous</button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg text-sm border border-border hover:bg-background-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* File Leave Modal */}
      {isFormOpen && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-md max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">File Leave Request</h3>
              <button onClick={() => setIsFormOpen(false)} className="p-2 rounded-lg hover:bg-background-tertiary transition-colors">
                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Leave Type</label>
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="leave_vacation">Vacation Leave</option>
                  <option value="leave_sick">Sick Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">Start Date</label>
                  <input type="date" className="input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground-muted mb-2">End Date</label>
                  <input type="date" className="input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Total Days</label>
                <input type="number" min="0.5" step="0.5" className="input" placeholder="e.g. 3" value={form.totalDays} onChange={(e) => setForm({ ...form, totalDays: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Reason</label>
                <textarea className="input resize-none" rows={3} placeholder="Briefly describe your reason..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsFormOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSubmitting} className={`btn-primary flex-1 ${isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}>
                  {isSubmitting ? 'Submitting...' : 'Submit'}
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
