'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useToast } from '@/lib/toast';

interface DashboardData {
  stats: {
    totalEmployees: number;
    regularCount: number;
    contractualCount: number;
    presentToday: number;
    lateToday: number;
    absentToday: number;
    pendingRequests: number;
    attendanceRate: number;
  };
  recentRequests: any[];
  recentActivity: any[];
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const role = session?.user?.role ?? '';
  const isAdmin = ['super_admin', 'admin', 'supervisor'].includes(role);
  const firstName = session?.user?.name?.split(' ')[0] ?? 'there';

  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [clockingIn, setClockingIn] = useState(false);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const handleApprove = async (id: string) => {
    await fetch(`/api/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    setData((prev) =>
      prev ? { ...prev, recentRequests: prev.recentRequests.filter((r) => r.id !== id) } : prev
    );
  };

  const handleReject = async (id: string) => {
    await fetch(`/api/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'rejected' }),
    });
    setData((prev) =>
      prev ? { ...prev, recentRequests: prev.recentRequests.filter((r) => r.id !== id) } : prev
    );
  };

  const handleTimeClock = async () => {
    setClockingIn(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputMethod: 'manual' }),
      });
      const resData = await res.json();
      if (!res.ok) { toast(resData.error ?? 'Failed to record attendance.', 'error'); return; }
      if (resData.action === 'time_in') {
        window.dispatchEvent(new CustomEvent('timeclock:in', { detail: { timeIn: resData.record.timeIn } }));
        toast('Time In recorded. Timer started!', 'success');
      } else if (resData.action === 'time_out') {
        window.dispatchEvent(new CustomEvent('timeclock:out'));
        toast('Time Out recorded.', 'success');
      }
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setClockingIn(false);
    }
  };

  const stats = data?.stats;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="card bg-gradient-to-r from-brand-red/20 to-brand-blue/10 border-brand-red/30">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-1">
              Good morning, {firstName}!
            </h2>
            <p className="text-foreground-muted">Here&apos;s what&apos;s happening with your team today.</p>
          </div>
          <Link href="/attendance" className="btn-primary flex items-center gap-2 w-fit">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Clock In Now
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      {isAdmin && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Employees"
            value={isLoading ? '—' : stats?.totalEmployees ?? 0}
            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            color="blue"
          />
          <StatCard
            title="Present Today"
            value={isLoading ? '—' : stats?.presentToday ?? 0}
            subtitle={stats ? `${stats.attendanceRate}% attendance` : undefined}
            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            color="green"
          />
          <StatCard
            title="Late Today"
            value={isLoading ? '—' : stats?.lateToday ?? 0}
            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            color="orange"
          />
          <StatCard
            title="Pending Requests"
            value={isLoading ? '—' : stats?.pendingRequests ?? 0}
            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
            color="purple"
          />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Today&apos;s Attendance</h3>
            <Link href="/attendance" className="text-sm text-brand-red hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-lg bg-background-secondary animate-pulse" />
              ))
            ) : data?.recentActivity?.length ? (
              data.recentActivity.map((record: any) => (
                <div key={record.id} className="flex items-center justify-between p-3 rounded-lg bg-background-secondary hover:bg-background-tertiary transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-medium">
                        {record.user?.firstName?.[0]}{record.user?.lastName?.[0]}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{record.user?.firstName} {record.user?.lastName}</p>
                      <p className="text-sm text-foreground-muted">
                        {record.timeIn ? `Time In: ${new Date(record.timeIn).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}` : 'No time recorded'}
                      </p>
                    </div>
                  </div>
                  <span className={`badge text-xs ${record.status === 'present' ? 'badge-success' : record.status === 'late' ? 'badge-warning' : 'badge-error'}`}>
                    {record.status.replace('_', ' ')}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-foreground-muted text-sm text-center py-6">No attendance records yet today.</p>
            )}
          </div>
        </div>

        {/* Pending Requests (admin) / Quick Actions (employee) */}
        {isAdmin ? (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Pending Requests</h3>
              <Link href="/requests" className="text-sm text-brand-red hover:underline">View All</Link>
            </div>
            <div className="space-y-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-14 rounded-lg bg-background-secondary animate-pulse" />)
              ) : data?.recentRequests?.length ? (
                data.recentRequests.map((req: any) => (
                  <div key={req.id} className="flex items-center justify-between p-3 rounded-lg bg-background-secondary hover:bg-background-tertiary transition-colors">
                    <div>
                      <p className="font-medium text-foreground">{req.user?.firstName} {req.user?.lastName}</p>
                      <p className="text-sm text-foreground-muted capitalize">
                        {req.type.replace('_', ' ')} • {new Date(req.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleApprove(req.id)} className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors" title="Approve">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      </button>
                      <button onClick={() => handleReject(req.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Reject">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-foreground-muted text-sm text-center py-6">No pending requests.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="card">
            <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleTimeClock}
                disabled={clockingIn}
                className="p-4 rounded-lg bg-background-secondary hover:bg-background-tertiary border border-border hover:border-emerald-500 transition-all text-left disabled:opacity-60"
              >
                <svg className="w-8 h-8 text-emerald-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium text-foreground">Time Clock</p>
                <p className="text-sm text-foreground-muted">{clockingIn ? 'Recording...' : 'Clock in / Clock out'}</p>
              </button>
              <Link href="/requests" className="p-4 rounded-lg bg-background-secondary hover:bg-background-tertiary border border-border hover:border-brand-red transition-all text-left">
                <svg className="w-8 h-8 text-brand-red mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="font-medium text-foreground">Request OT</p>
                <p className="text-sm text-foreground-muted">Submit overtime request</p>
              </Link>
              <Link href="/requests" className="p-4 rounded-lg bg-background-secondary hover:bg-background-tertiary border border-border hover:border-brand-blue transition-all text-left">
                <svg className="w-8 h-8 text-brand-blue mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                <p className="font-medium text-foreground">Cash Advance</p>
                <p className="text-sm text-foreground-muted">Request cash advance</p>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Company stats (admin) */}
      {isAdmin && stats && (
        <div className="card">
          <h3 className="text-lg font-semibold text-foreground mb-4">Workforce Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-background-secondary">
              <p className="text-sm text-foreground-muted mb-1">Regular Employees</p>
              <p className="text-2xl font-bold text-foreground">{stats.regularCount}</p>
            </div>
            <div className="p-4 rounded-lg bg-background-secondary">
              <p className="text-sm text-foreground-muted mb-1">Contractual</p>
              <p className="text-2xl font-bold text-foreground">{stats.contractualCount}</p>
            </div>
            <div className="p-4 rounded-lg bg-background-secondary">
              <p className="text-sm text-foreground-muted mb-1">Absent Today</p>
              <p className="text-2xl font-bold text-red-400">{stats.absentToday}</p>
            </div>
            <div className="p-4 rounded-lg bg-background-secondary">
              <p className="text-sm text-foreground-muted mb-1">Attendance Rate</p>
              <p className="text-2xl font-bold text-brand-red">{stats.attendanceRate}%</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'orange' | 'purple';
}

function StatCard({ title, value, subtitle, icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-500/20 text-blue-400',
    green: 'bg-emerald-500/20 text-emerald-500',
    orange: 'bg-amber-500/20 text-amber-500',
    purple: 'bg-purple-500/20 text-purple-400',
  };

  return (
    <div className="card hover:scale-105 transition-transform">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>{icon}</div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-foreground-muted">{title}</p>
      {subtitle && <p className="text-xs text-brand-red mt-1">{subtitle}</p>}
    </div>
  );
}
