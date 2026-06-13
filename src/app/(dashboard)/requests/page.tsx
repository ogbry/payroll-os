'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';

type RequestTab = 'all' | 'overtime' | 'cash_advance' | 'salary_loan' | 'bale';
type RequestType = 'overtime' | 'cash_advance' | 'salary_loan' | 'bale';

interface RequestItem {
  id: string;
  type: RequestType;
  status: string;
  data: any;
  createdAt: string;
  user: { id: string; employeeId: string; firstName: string; lastName: string; department?: string };
  reviewedBy?: { firstName: string; lastName: string };
  reviewedAt?: string;
  remarks?: string;
}

const defaultOtForm = { date: '', hours: '', reason: '' };
const defaultCaForm = { amount: '', purpose: '', paybackPeriod: '1' };
const defaultLoanForm = { loanAmount: '', loanTerm: '6', purpose: 'Medical', notes: '' };
const PAGE_SIZE = 10;

export default function RequestsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const role = session?.user?.role ?? '';
  const isAdmin = ['super_admin', 'admin', 'supervisor'].includes(role);

  const [activeTab, setActiveTab] = useState<RequestTab>('all');
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [requestType, setRequestType] = useState<RequestType>('overtime');
  const [otForm, setOtForm] = useState(defaultOtForm);
  const [caForm, setCaForm] = useState(defaultCaForm);
  const [loanForm, setLoanForm] = useState(defaultLoanForm);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loanInterestRate, setLoanInterestRate] = useState(1);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (activeTab !== 'all') params.set('type', activeTab);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));

    const res = await fetch(`/api/requests?${params}`);
    const data = await res.json();
    setRequests(data.requests ?? []);
    setTotal(data.total ?? 0);
    setStats(data.stats ?? { pending: 0, approved: 0, rejected: 0 });
    setIsLoading(false);
  }, [activeTab, page]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // Reset page when tab changes
  useEffect(() => { setPage(1); }, [activeTab]);

  // Fetch loan interest rate from settings once
  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data.settings?.salaryLoanInterestRate != null) {
          setLoanInterestRate(Number(data.settings.salaryLoanInterestRate));
        }
      })
      .catch(() => {});
  }, []);

  const handleApprove = async (id: string) => {
    try {
      const res = await fetch(`/api/requests/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'approved' }) });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to approve request.', 'error'); return; }
      toast('Request approved.', 'success');
      fetchRequests();
    } catch {
      toast('Network error. Please try again.', 'error');
    }
  };

  const handleReject = async (id: string) => {
    try {
      const res = await fetch(`/api/requests/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'rejected' }) });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to reject request.', 'error'); return; }
      toast('Request rejected.', 'info');
      fetchRequests();
    } catch {
      toast('Network error. Please try again.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);

    const payload = (() => {
      if (requestType === 'overtime') return { type: 'overtime', data: { date: otForm.date, hours: Number(otForm.hours), reason: otForm.reason } };
      if (requestType === 'cash_advance' || requestType === 'bale') return { type: requestType, data: { amount: Number(caForm.amount), purpose: caForm.purpose, paybackPeriod: Number(caForm.paybackPeriod) } };
      return { type: 'salary_loan', data: { loanAmount: Number(loanForm.loanAmount), loanTerm: Number(loanForm.loanTerm), purpose: loanForm.purpose, notes: loanForm.notes } };
    })();

    const res = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    setIsSubmitting(false);

    if (!res.ok) { setSubmitError(data.error ?? 'Failed to submit request.'); return; }

    setIsModalOpen(false);
    setOtForm(defaultOtForm);
    setCaForm(defaultCaForm);
    setLoanForm(defaultLoanForm);
    fetchRequests();
  };

  const getStatusBadge = (status: string) => ({ pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-error' }[status] ?? 'badge-info');

  const getTypeBadge = (type: string) => {
    const map: Record<string, { class: string; label: string }> = {
      overtime: { class: 'badge-info', label: '⏰ Overtime' },
      cash_advance: { class: 'badge-warning', label: '💵 Cash Advance' },
      salary_loan: { class: 'badge-success', label: '🏦 Salary Loan' },
      bale: { class: 'badge-warning', label: '💰 Bale' },
    };
    return map[type] ?? { class: 'badge-info', label: type };
  };

  const getDetails = (req: RequestItem) => {
    const d = req.data;
    if (req.type === 'overtime') return `${d.hours} hours — ${d.reason}`;
    if (req.type === 'salary_loan') return `₱${Number(d.loanAmount).toLocaleString()} (${d.loanTerm} months) — ${d.purpose}`;
    return `₱${Number(d.amount).toLocaleString()} — ${d.purpose}`;
  };

  const tabs: { id: RequestTab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'overtime', label: 'Overtime' },
    { id: 'cash_advance', label: 'Cash Advance' },
    { id: 'salary_loan', label: 'Salary Loan' },
    { id: 'bale', label: 'Bale' },
  ];

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Requests</h2>
          <p className="text-foreground-muted">Manage overtime, cash advance, and salary loan requests</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2 w-fit">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          New Request
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="card bg-gradient-to-r from-amber-500/10 to-transparent border-amber-500/30">
          <p className="text-sm text-foreground-muted">Pending</p>
          <p className="text-3xl font-bold text-amber-500">{stats.pending}</p>
        </div>
        <div className="card bg-gradient-to-r from-green-500/10 to-transparent border-green-500/30">
          <p className="text-sm text-foreground-muted">Approved</p>
          <p className="text-3xl font-bold text-green-500">{stats.approved}</p>
        </div>
        <div className="card bg-gradient-to-r from-red-500/10 to-transparent border-red-500/30">
          <p className="text-sm text-foreground-muted">Rejected</p>
          <p className="text-3xl font-bold text-red-400">{stats.rejected}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-background-secondary p-1 rounded-xl w-full overflow-x-auto">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-brand-red text-white shadow-sm' : 'text-foreground-muted hover:text-foreground hover:bg-background-tertiary'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div className="card">
        {isLoading ? (
          <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 rounded-lg bg-background-secondary animate-pulse" />)}</div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-14 h-14 mx-auto mb-4 text-foreground-muted opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            <p className="text-foreground-muted">No requests found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => {
              const typeBadge = getTypeBadge(request.type);
              return (
                <div key={request.id} className="p-4 rounded-xl bg-background-secondary hover:bg-background-tertiary transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs font-medium">{request.user?.firstName?.[0]}{request.user?.lastName?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{request.user?.firstName} {request.user?.lastName}</p>
                        <p className="text-sm text-foreground-muted">{request.user?.department} • {new Date(request.createdAt).toLocaleDateString()}</p>
                        <p className="text-sm text-foreground mt-1">{getDetails(request)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`badge text-xs ${typeBadge.class}`}>{typeBadge.label}</span>
                        <span className={`badge text-xs ${getStatusBadge(request.status)}`}>{request.status}</span>
                      </div>
                      {isAdmin && request.status === 'pending' && (
                        <div className="flex gap-1">
                          <button onClick={() => handleApprove(request.id)} className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors" title="Approve">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                          </button>
                          <button onClick={() => handleReject(request.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Reject">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
      )}

      {/* New Request Modal */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="modal-card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">New Request</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-lg hover:bg-background-tertiary transition-colors">
                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {/* Request type selector */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {(['overtime', 'cash_advance', 'salary_loan', 'bale'] as RequestType[]).map((t) => (
                <button key={t} onClick={() => setRequestType(t)} className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${requestType === t ? 'bg-brand-red text-white' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'}`}>
                  {t.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {submitError && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">{submitError}</div>}

              {requestType === 'overtime' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Date</label>
                    <input type="date" className="input" value={otForm.date} onChange={(e) => setOtForm({ ...otForm, date: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Overtime Hours</label>
                    <input type="number" className="input" placeholder="3" min="0.5" step="0.5" value={otForm.hours} onChange={(e) => setOtForm({ ...otForm, hours: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Reason</label>
                    <textarea className="input resize-none" rows={3} placeholder="Reason for overtime..." value={otForm.reason} onChange={(e) => setOtForm({ ...otForm, reason: e.target.value })} required />
                  </div>
                </>
              )}

              {(requestType === 'cash_advance' || requestType === 'bale') && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Amount (₱)</label>
                    <input type="number" className="input" placeholder="5000" min="100" value={caForm.amount} onChange={(e) => setCaForm({ ...caForm, amount: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Purpose</label>
                    <input type="text" className="input" placeholder="Medical emergency" value={caForm.purpose} onChange={(e) => setCaForm({ ...caForm, purpose: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Payback Period</label>
                    <select className="input" value={caForm.paybackPeriod} onChange={(e) => setCaForm({ ...caForm, paybackPeriod: e.target.value })}>
                      <option value="1">1 pay period</option>
                      <option value="2">2 pay periods</option>
                      <option value="3">3 pay periods</option>
                    </select>
                  </div>
                </>
              )}

              {requestType === 'salary_loan' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Loan Amount (₱)</label>
                    <input type="number" className="input" placeholder="20000" min="1000" max="50000" value={loanForm.loanAmount} onChange={(e) => setLoanForm({ ...loanForm, loanAmount: e.target.value })} required />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Loan Term</label>
                      <select className="input" value={loanForm.loanTerm} onChange={(e) => setLoanForm({ ...loanForm, loanTerm: e.target.value })}>
                        {[3, 6, 12].map((m) => <option key={m} value={m}>{m} months</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Purpose</label>
                      <select className="input" value={loanForm.purpose} onChange={(e) => setLoanForm({ ...loanForm, purpose: e.target.value })}>
                        {['Medical', 'Education', 'Home', 'Emergency', 'Personal'].map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Notes (optional)</label>
                    <textarea className="input resize-none" rows={2} value={loanForm.notes} onChange={(e) => setLoanForm({ ...loanForm, notes: e.target.value })} />
                  </div>
                  {loanForm.loanAmount && (
                    <div className="p-3 rounded-lg bg-background-secondary text-sm space-y-1">
                      <div className="flex justify-between"><span className="text-foreground-muted">Interest rate</span><span className="font-medium">{loanInterestRate}%</span></div>
                      <div className="flex justify-between"><span className="text-foreground-muted">Monthly payment</span><span className="font-medium">₱{(Number(loanForm.loanAmount) * (1 + loanInterestRate / 100) / Number(loanForm.loanTerm)).toFixed(2)}</span></div>
                      <div className="flex justify-between"><span className="text-foreground-muted">Total repayment</span><span className="font-medium">₱{(Number(loanForm.loanAmount) * (1 + loanInterestRate / 100)).toFixed(2)}</span></div>
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSubmitting} className={`btn-primary flex-1 ${isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}>
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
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

function Pagination({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (p: number) => void }) {
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-foreground-muted">Showing {start}–{end} of {total}</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className="px-3 py-1.5 rounded-lg text-sm bg-background-secondary text-foreground-muted hover:bg-background-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Prev</button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
          .reduce<(number | '...')[]>((acc, p, idx, arr) => {
            if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('...');
            acc.push(p);
            return acc;
          }, [])
          .map((p, i) =>
            p === '...' ? (
              <span key={`ellipsis-${i}`} className="px-2 py-1.5 text-sm text-foreground-muted">…</span>
            ) : (
              <button key={p} onClick={() => onChange(p as number)} className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${page === p ? 'bg-brand-red text-white' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'}`}>{p}</button>
            )
          )}
        <button onClick={() => onChange(page + 1)} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg text-sm bg-background-secondary text-foreground-muted hover:bg-background-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
      </div>
    </div>
  );
}
