'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';

type InputMethod = 'biometric' | 'manual';

interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  inputMethod: string;
  status: string;
  approvalStatus: string;
  overtimeHours: number;
  remarks?: string;
  user: { id: string; employeeId: string; firstName: string; lastName: string };
}

export default function AttendancePage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const role = session?.user?.role ?? '';
  const isAdmin = ['super_admin', 'admin', 'supervisor'].includes(role);

  // Use local date (not UTC) so PH timezone doesn't roll back to yesterday
  const today = (() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  })();

  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [manualEntryEnabled, setManualEntryEnabled] = useState(true);
  const [manualRequiresApproval, setManualRequiresApproval] = useState(true);
  const [inputMethod, setInputMethod] = useState<InputMethod>('biometric');
  const [selectedDate, setSelectedDate] = useState(today);
  const isToday = selectedDate === today;

  // Employee search for admin manual entry
  const [empSearch, setEmpSearch] = useState('');
  const [empResults, setEmpResults] = useState<{ id: string; employeeId: string; firstName: string; lastName: string }[]>([]);
  const [empSearchOpen, setEmpSearchOpen] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [scanResult, setScanResult] = useState<{ action: string } | null>(null);
  const [isClockingIn, setIsClockingIn] = useState(false);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState({ present: 0, late: 0, absent: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual entry form
  const [manualForm, setManualForm] = useState({
    userId: '', date: today, timeIn: '', timeOut: '',
    status: 'present', overtimeHours: '0', remarks: '',
  });

  // Sync manual form date whenever the selected date changes (e.g., admin picks a past date)
  useEffect(() => {
    setManualForm((f) => ({ ...f, date: selectedDate }));
  }, [selectedDate]);

  useEffect(() => {
    if (!empSearch.trim()) { setEmpResults([]); return; }
    const timer = setTimeout(() => {
      fetch(`/api/employees?search=${encodeURIComponent(empSearch)}&limit=8`)
        .then((r) => r.json())
        .then((d) => setEmpResults(d.employees ?? []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [empSearch]);

  const fetchAttendance = useCallback(async () => {
    setIsLoading(true);
    const res = await fetch(`/api/attendance?date=${selectedDate}&limit=100`);
    const data = await res.json();
    const r = data.records ?? [];
    setRecords(r);
    setStats({
      present: r.filter((x: any) => x.status === 'present' || x.status === 'late').length,
      late: r.filter((x: any) => x.status === 'late').length,
      absent: r.filter((x: any) => x.status === 'absent').length,
    });
    setIsLoading(false);
  }, [selectedDate]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // Refresh when clock-in/out happens from the widget or dashboard
  useEffect(() => {
    const refresh = () => fetchAttendance();
    window.addEventListener('timeclock:in', refresh);
    window.addEventListener('timeclock:out', refresh);
    window.addEventListener('timeclock:refresh', refresh);
    return () => {
      window.removeEventListener('timeclock:in', refresh);
      window.removeEventListener('timeclock:out', refresh);
      window.removeEventListener('timeclock:refresh', refresh);
    };
  }, [fetchAttendance]);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        const s = data.settings ?? {};
        const bio = s.biometricEnabled ?? true;
        const manual = s.manualEntryEnabled ?? true;
        setBiometricEnabled(bio);
        setManualEntryEnabled(manual);
        setManualRequiresApproval(s.manualEntryRequiresApproval ?? true);
        setInputMethod(bio ? 'biometric' : manual ? 'manual' : 'manual');
      })
      .catch(() => { toast('Could not load attendance settings.', 'warning'); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBiometricScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    setScanComplete(false);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputMethod: 'biometric' }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Failed to record attendance.', 'error');
        return;
      }
      setScanResult(data);
      setScanComplete(true);
      toast(`${data.action === 'time_out' ? 'Time Out' : 'Time In'} recorded successfully.`, 'success');
      if (data.action === 'time_in') {
        window.dispatchEvent(new CustomEvent('timeclock:in', { detail: { timeIn: data.record.timeIn } }));
      } else if (data.action === 'time_out') {
        window.dispatchEvent(new CustomEvent('timeclock:out'));
      }
      fetchAttendance();
      setTimeout(() => { setScanComplete(false); setScanResult(null); }, 4000);
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...manualForm,
          overtimeHours: Number(manualForm.overtimeHours),
          inputMethod: 'manual',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Failed to save attendance entry.', 'error');
        return;
      }
      toast('Attendance entry saved successfully.', 'success');
      if (data.action === 'time_in') {
        window.dispatchEvent(new CustomEvent('timeclock:in', { detail: { timeIn: data.record.timeIn } }));
      } else if (data.action === 'time_out') {
        window.dispatchEvent(new CustomEvent('timeclock:out'));
      }
      setManualForm({ userId: '', date: today, timeIn: '', timeOut: '', status: 'present', overtimeHours: '0', remarks: '' });
      fetchAttendance();
    } catch {
      toast('Network error. Please try again.', 'error');
    }
  };

  const handleTimeClock = async () => {
    if (isClockingIn) return;
    setIsClockingIn(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputMethod: 'manual' }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to record attendance.', 'error'); return; }
      if (data.action === 'time_in') {
        window.dispatchEvent(new CustomEvent('timeclock:in', { detail: { timeIn: data.record.timeIn } }));
        toast('Time In recorded!', 'success');
      } else if (data.action === 'time_out') {
        window.dispatchEvent(new CustomEvent('timeclock:out'));
        toast('Time Out recorded!', 'success');
      }
      fetchAttendance();
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setIsClockingIn(false);
    }
  };

  const handleApproval = async (id: string, approvalStatus: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/attendance/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Failed to update record.', 'error');
        return;
      }
      toast(`Manual entry ${approvalStatus}.`, approvalStatus === 'approved' ? 'success' : 'info');
      fetchAttendance();
    } catch {
      toast('Network error. Please try again.', 'error');
    }
  };

  const filteredRecords = records.filter((r) => {
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const matchesSearch = !searchQuery ||
      `${r.user?.firstName} ${r.user?.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.user?.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const formatTime = (dt: string | null) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
  };

  const pendingCount = records.filter((r) => r.approvalStatus === 'pending').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Attendance</h2>
          <p className="text-foreground-muted">Record and monitor employee attendance</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Date picker */}
          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input w-auto text-sm"
          />
          {/* Input method toggle — only for today */}
          {isToday && (
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-background-secondary text-foreground-muted/40 border border-border cursor-not-allowed select-none">
                🔐 <span className="hidden sm:inline">Biometric</span>
                <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full font-semibold leading-tight">Soon</span>
              </div>
              {manualEntryEnabled && (
                <button onClick={() => setInputMethod('manual')} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${inputMethod === 'manual' ? 'bg-brand-blue text-white border-brand-blue' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary border-border'}`}>
                  ✏️ <span className="hidden sm:inline">Manual Entry</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Time Recording — visible for today (everyone) or any date (admin only) */}
        {(isToday || isAdmin) && (
          <div className="lg:col-span-1 space-y-4">
            <div className="card">
              <h3 className="text-lg font-semibold text-foreground mb-4">Time Clock</h3>

              {/* Clock In / Clock Out — shown for today */}
              {isToday && (() => {
                const myRecord = records.find(r => r.userId === session?.user?.id);
                const isClockedIn = !!(myRecord?.timeIn && !myRecord?.timeOut);
                const isComplete = !!(myRecord?.timeIn && myRecord?.timeOut);
                return isComplete ? (
                  <div className="flex flex-col items-center py-5 mb-4">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center mb-3">
                      <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p className="font-semibold text-foreground">Attendance complete</p>
                    <p className="text-sm text-foreground-muted mt-1">
                      {formatTime(myRecord?.timeIn ?? null)} – {formatTime(myRecord?.timeOut ?? null)}
                    </p>
                    {isAdmin && <div className="border-t border-border w-full mt-5" />}
                  </div>
                ) : (
                  <div className="mb-4">
                    <button
                      onClick={handleTimeClock}
                      disabled={isClockingIn}
                      className={`w-full py-5 rounded-xl text-base font-semibold transition-all disabled:opacity-60 flex flex-col items-center gap-1 ${
                        isClockedIn
                          ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isClockingIn ? (
                          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                        <span>{isClockingIn ? 'Recording...' : isClockedIn ? 'Clock Out' : 'Clock In'}</span>
                      </div>
                      {isClockedIn && myRecord?.timeIn && (
                        <span className="text-xs opacity-60">Since {formatTime(myRecord.timeIn)}</span>
                      )}
                    </button>
                    {isAdmin && <div className="border-t border-border mt-5" />}
                  </div>
                );
              })()}

              {/* Manual entry form — shown when manual mode is active */}
              {(inputMethod === 'manual' || isAdmin) && (
                <form onSubmit={handleManualEntry} className="space-y-4">
                  {isAdmin && (
                  <div className="relative">
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Employee</label>
                      <input
                        type="text"
                        className="input"
                        placeholder="Search by name or ID..."
                        value={empSearch}
                        onChange={(e) => { setEmpSearch(e.target.value); setEmpSearchOpen(true); setManualForm((f) => ({ ...f, userId: '' })); }}
                        onFocus={() => setEmpSearchOpen(true)}
                        required={!manualForm.userId}
                      />
                      {manualForm.userId && (
                        <p className="text-xs text-emerald-500 mt-1">✓ Employee selected</p>
                      )}
                      {empSearchOpen && empResults.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-background-secondary border border-border rounded-xl shadow-lg overflow-hidden">
                          {empResults.map((emp) => (
                            <button
                              key={emp.id}
                              type="button"
                              className="w-full px-4 py-2.5 text-left hover:bg-background-tertiary transition-colors flex items-center gap-3"
                              onClick={() => {
                                setManualForm((f) => ({ ...f, userId: emp.id }));
                                setEmpSearch(`${emp.firstName} ${emp.lastName} (${emp.employeeId})`);
                                setEmpSearchOpen(false);
                              }}
                            >
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
                                <span className="text-white text-xs font-bold">{emp.firstName[0]}{emp.lastName[0]}</span>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-foreground">{emp.firstName} {emp.lastName}</p>
                                <p className="text-xs text-foreground-muted font-mono">{emp.employeeId}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Date</label>
                    <input type="date" value={manualForm.date} onChange={(e) => setManualForm({ ...manualForm, date: e.target.value })} className="input" required />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Time In</label>
                      <input type="time" value={manualForm.timeIn} onChange={(e) => setManualForm({ ...manualForm, timeIn: e.target.value })} className="input" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Time Out</label>
                      <input type="time" value={manualForm.timeOut} onChange={(e) => setManualForm({ ...manualForm, timeOut: e.target.value })} className="input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Status</label>
                      <select value={manualForm.status} onChange={(e) => setManualForm({ ...manualForm, status: e.target.value })} className="input">
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                        <option value="half_day">Half Day</option>
                        <option value="on_leave">On Leave</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground-muted mb-2">Overtime (hrs)</label>
                      <input type="number" min="0" step="0.5" value={manualForm.overtimeHours} onChange={(e) => setManualForm({ ...manualForm, overtimeHours: e.target.value })} className="input" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!isAdmin && (
                      <button type="button" onClick={() => setInputMethod('biometric')} className="btn w-1/3 bg-background-secondary text-foreground-muted hover:bg-background-tertiary border border-border">
                        Cancel
                      </button>
                    )}
                    <button type="submit" className={`btn-primary ${!isAdmin ? 'w-2/3' : 'w-full'}`}>Save Entry</button>
                  </div>
                  {!isAdmin && manualRequiresApproval && (
                    <p className="text-xs text-amber-500 text-center">This entry will require supervisor approval.</p>
                  )}
                </form>
              )}
            </div>

            {/* Current Time — only when viewing today */}
            {isToday && (
              <div className="card">
                <div className="text-center">
                  <p className="text-foreground-muted text-sm">Current Time</p>
                  <p className="text-3xl font-bold text-foreground font-mono"><CurrentTime /></p>
                  <p className="text-foreground-muted text-sm mt-1">{new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Attendance Log */}
        <div className={(isToday || isAdmin) ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="card">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {isToday ? "Today's Attendance" : `Attendance — ${new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`}
                </h3>
                {pendingCount > 0 && isAdmin && (
                  <p className="text-xs text-amber-500 mt-0.5">{pendingCount} manual {pendingCount === 1 ? 'entry' : 'entries'} pending approval</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {isAdmin && (
                  <>
                    <span className="badge badge-success">Present: {stats.present}</span>
                    <span className="badge badge-warning">Late: {stats.late}</span>
                    <span className="badge badge-error">Absent: {stats.absent}</span>
                  </>
                )}
              </div>
            </div>

            {/* Admin view — search, filter, full table */}
            {isAdmin && (
              <>
                <div className="flex gap-2 mb-4">
                  <div className="flex-1 relative">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input type="text" placeholder="Search employee..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input pl-9 text-sm" />
                  </div>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto text-sm">
                    <option value="">All</option>
                    <option value="present">Present</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                  </select>
                </div>

                {isLoading ? (
                  <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 rounded-lg bg-background-secondary animate-pulse" />)}</div>
                ) : (
                  <div className="overflow-x-auto -mx-2">
                    <table className="w-full min-w-[560px]">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Employee</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted hidden sm:table-cell">ID</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Time In</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Time Out</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted hidden md:table-cell">Method</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Status</th>
                          <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Approval</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecords.length === 0 ? (
                          <tr><td colSpan={7} className="py-8 text-center text-foreground-muted">No attendance records for this date.</td></tr>
                        ) : (
                          filteredRecords.map((record) => (
                            <tr key={record.id} className="border-b border-border/50 hover:bg-background-secondary transition-colors">
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
                                    <span className="text-white text-xs font-medium">{record.user?.firstName?.[0]}{record.user?.lastName?.[0]}</span>
                                  </div>
                                  <span className="font-medium text-foreground text-sm">{record.user?.firstName} {record.user?.lastName}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-foreground-muted font-mono text-xs hidden sm:table-cell">{record.user?.employeeId}</td>
                              <td className="py-3 px-3 text-foreground text-sm">{formatTime(record.timeIn)}</td>
                              <td className="py-3 px-3 text-foreground-muted text-sm">{formatTime(record.timeOut)}</td>
                              <td className="py-3 px-3 hidden md:table-cell">
                                <span className={`badge text-xs ${record.inputMethod === 'biometric' ? 'badge-success' : 'badge-warning'}`}>
                                  {record.inputMethod === 'biometric' ? '🔐 Bio' : '✏️ Manual'}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span className={`badge text-xs ${record.status === 'present' ? 'badge-success' : record.status === 'late' ? 'badge-warning' : 'badge-error'}`}>
                                  {record.status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                {record.approvalStatus === 'pending' ? (
                                  <div className="flex items-center gap-1">
                                    <button onClick={() => handleApproval(record.id, 'approved')} title="Approve" className="p-1.5 rounded bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors">
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                    </button>
                                    <button onClick={() => handleApproval(record.id, 'rejected')} title="Reject" className="p-1.5 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                  </div>
                                ) : record.approvalStatus === 'rejected' ? (
                                  <span className="badge badge-error text-xs">Rejected</span>
                                ) : (
                                  <span className="text-xs text-foreground-muted">—</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* Employee view — single record card */}
            {!isAdmin && (
              isLoading ? (
                <div className="space-y-3">
                  <div className="h-8 w-24 rounded-lg bg-background-secondary animate-pulse" />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-20 rounded-lg bg-background-secondary animate-pulse" />
                    <div className="h-20 rounded-lg bg-background-secondary animate-pulse" />
                  </div>
                </div>
              ) : records.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="w-14 h-14 rounded-full bg-background-secondary flex items-center justify-center mb-3">
                    <svg className="w-7 h-7 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="font-medium text-foreground">No record for this day</p>
                  <p className="text-sm text-foreground-muted mt-1">Use the Time Clock to clock in</p>
                </div>
              ) : records.map((record) => (
                <div key={record.id} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`badge text-sm px-3 py-1 ${record.status === 'present' ? 'badge-success' : record.status === 'late' ? 'badge-warning' : 'badge-error'}`}>
                      {record.status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </span>
                    {record.approvalStatus === 'pending' && (
                      <span className="badge badge-warning text-xs">Pending Approval</span>
                    )}
                    {record.approvalStatus === 'rejected' && (
                      <span className="badge badge-error text-xs">Rejected</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-background-secondary">
                      <p className="text-xs text-foreground-muted mb-1">Time In</p>
                      <p className="text-xl font-bold text-foreground font-mono">{formatTime(record.timeIn)}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-background-secondary">
                      <p className="text-xs text-foreground-muted mb-1">Time Out</p>
                      <p className={`text-xl font-bold font-mono ${record.timeOut ? 'text-foreground' : 'text-foreground-muted'}`}>
                        {formatTime(record.timeOut)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <span className={`badge text-xs ${record.inputMethod === 'biometric' ? 'badge-success' : 'badge-warning'}`}>
                      {record.inputMethod === 'biometric' ? '🔐 Biometric' : '✏️ Manual'}
                    </span>
                    {record.overtimeHours > 0 && (
                      <span className="badge badge-info text-xs">OT: {record.overtimeHours.toFixed(1)}h</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CurrentTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  return <>{time.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</>;
}
