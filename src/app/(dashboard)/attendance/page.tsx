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
      setManualForm({ userId: '', date: today, timeIn: '', timeOut: '', status: 'present', overtimeHours: '0', remarks: '' });
      fetchAttendance();
    } catch {
      toast('Network error. Please try again.', 'error');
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
          {isToday && (biometricEnabled || manualEntryEnabled) && (
            <div className="flex rounded-lg overflow-hidden border border-border">
              {biometricEnabled && (
                <button onClick={() => setInputMethod('biometric')} className={`px-3 py-2 text-xs font-medium transition-colors ${inputMethod === 'biometric' ? 'bg-brand-red text-white' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'}`}>
                  🔐 <span className="hidden sm:inline">Biometric</span>
                </button>
              )}
              {manualEntryEnabled && (
                <button onClick={() => setInputMethod('manual')} className={`px-3 py-2 text-xs font-medium transition-colors ${inputMethod === 'manual' ? 'bg-brand-blue text-white' : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'}`}>
                  ✏️ <span className="hidden sm:inline">Manual</span>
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
              <h3 className="text-lg font-semibold text-foreground mb-4">
                {isToday && inputMethod === 'biometric' ? 'Biometric Scanner' : 'Manual Entry'}
              </h3>

              {isToday && inputMethod === 'biometric' && biometricEnabled ? (
                <div className="flex flex-col items-center">
                  <div
                    className={`relative w-48 h-48 rounded-full bg-background-secondary border-4 transition-all duration-500 flex items-center justify-center cursor-pointer ${isScanning ? 'border-brand-blue animate-pulse' : scanComplete ? 'border-brand-red' : 'border-border hover:border-brand-red'}`}
                    onClick={handleBiometricScan}
                  >
                    <svg className={`w-24 h-24 transition-colors ${isScanning ? 'text-brand-blue' : scanComplete ? 'text-brand-red' : 'text-foreground-muted'}`} fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.81 4.47c-.08 0-.16-.02-.23-.06C15.66 3.42 14 3 12.01 3c-1.98 0-3.86.47-5.57 1.41-.24.13-.54.04-.68-.2-.13-.24-.04-.55.2-.68C7.82 2.52 9.86 2 12.01 2c2.13 0 3.99.47 6.03 1.52.25.13.34.43.21.67-.09.18-.26.28-.44.28zM3.5 9.72c-.1 0-.2-.03-.29-.09-.23-.16-.28-.47-.12-.7.99-1.4 2.25-2.5 3.75-3.27C9.98 4.04 14 4.03 17.15 5.65c1.5.77 2.76 1.86 3.75 3.25.16.22.11.54-.12.7-.23.16-.54.11-.7-.12-.9-1.26-2.04-2.25-3.39-2.94-2.87-1.47-6.54-1.47-9.4.01-1.36.7-2.5 1.7-3.4 2.96-.08.14-.23.21-.39.21zm6.25 12.07c-.13 0-.26-.05-.35-.15-.87-.87-1.34-1.43-2.01-2.64-.69-1.23-1.05-2.73-1.05-4.34 0-2.97 2.54-5.39 5.66-5.39s5.66 2.42 5.66 5.39c0 .28-.22.5-.5.5s-.5-.22-.5-.5c0-2.42-2.09-4.39-4.66-4.39-2.57 0-4.66 1.97-4.66 4.39 0 1.44.32 2.77.93 3.85.64 1.15 1.08 1.64 1.85 2.42.19.2.19.51 0 .71-.11.1-.24.15-.37.15zm7.17-1.85c-1.19 0-2.24-.3-3.1-.89-1.49-1.01-2.38-2.65-2.38-4.39 0-.28.22-.5.5-.5s.5.22.5.5c0 1.41.72 2.74 1.94 3.56.71.48 1.54.71 2.54.71.24 0 .64-.03 1.04-.1.27-.05.53.13.58.41.05.27-.13.53-.41.58-.57.11-1.07.12-1.21.12zM14.91 22c-.04 0-.09-.01-.13-.02-1.59-.44-2.63-1.03-3.72-2.1-1.4-1.39-2.17-3.24-2.17-5.22 0-1.62 1.38-2.94 3.08-2.94 1.7 0 3.08 1.32 3.08 2.94 0 1.07.93 1.94 2.08 1.94s2.08-.87 2.08-1.94c0-3.77-3.25-6.83-7.25-6.83-2.84 0-5.44 1.58-6.61 4.03-.39.81-.59 1.76-.59 2.8 0 .78.07 2.01.67 3.61.1.26-.03.55-.29.64-.26.1-.55-.04-.64-.29-.49-1.31-.73-2.61-.73-3.96 0-1.2.23-2.29.68-3.24 1.33-2.79 4.28-4.6 7.51-4.6 4.55 0 8.25 3.51 8.25 7.83 0 1.62-1.38 2.94-3.08 2.94s-3.08-1.32-3.08-2.94c0-1.07-.93-1.94-2.08-1.94s-2.08.87-2.08 1.94c0 1.71.66 3.31 1.87 4.51.95.94 1.86 1.46 3.27 1.85.27.07.42.35.35.61-.05.23-.26.38-.47.38z" />
                    </svg>
                    {isScanning && <div className="absolute inset-0 rounded-full border-4 border-brand-blue opacity-50 animate-ping" />}
                    {scanComplete && (
                      <div className="absolute inset-0 flex items-center justify-center bg-brand-red/20 rounded-full">
                        <svg className="w-16 h-16 text-brand-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className={`mt-4 text-center font-medium ${isScanning ? 'text-brand-blue' : scanComplete ? 'text-brand-red' : 'text-foreground-muted'}`}>
                    {isScanning ? 'Scanning fingerprint...' : scanComplete ? `${scanResult?.action === 'time_out' ? 'Time Out' : 'Time In'} recorded!` : 'Tap to scan fingerprint'}
                  </p>
                  {scanComplete && (
                    <div className="mt-4 p-3 rounded-lg bg-brand-red/10 border border-brand-red/30 w-full">
                      <p className="text-sm text-foreground-muted">{session?.user?.name}</p>
                      <p className="text-sm text-brand-red">{new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  )}
                </div>
              ) : (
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
                    {isAdmin && (
                      <div>
                        <label className="block text-sm font-medium text-foreground-muted mb-2">Overtime (hrs)</label>
                        <input type="number" min="0" step="0.5" value={manualForm.overtimeHours} onChange={(e) => setManualForm({ ...manualForm, overtimeHours: e.target.value })} className="input" />
                      </div>
                    )}
                  </div>
                  <button type="submit" className="btn-primary w-full">Save Entry</button>
                  {manualRequiresApproval && (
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
                <span className="badge badge-success">Present: {stats.present}</span>
                <span className="badge badge-warning">Late: {stats.late}</span>
                <span className="badge badge-error">Absent: {stats.absent}</span>
              </div>
            </div>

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
                      {isAdmin && <th className="text-left py-3 px-3 text-sm font-medium text-foreground-muted">Approval</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.length === 0 ? (
                      <tr><td colSpan={isAdmin ? 7 : 6} className="py-8 text-center text-foreground-muted">No attendance records for this date.</td></tr>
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
                          {isAdmin && (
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
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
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
