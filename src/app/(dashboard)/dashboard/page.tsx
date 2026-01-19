'use client';

import { useAuth } from '@/contexts/AuthContext';
import { DashboardStats } from '@/types';

// Mock dashboard data
const mockStats: DashboardStats = {
    totalEmployees: 156,
    presentToday: 142,
    lateToday: 8,
    absentToday: 6,
    pendingRequests: 12,
    totalPayroll: 2850000,
    attendanceRate: 91.03,
};

const recentActivity = [
    { id: 1, name: 'Ana Cruz', action: 'Time In', time: '8:02 AM', status: 'on-time' },
    { id: 2, name: 'Pedro Garcia', action: 'Time In', time: '8:15 AM', status: 'late' },
    { id: 3, name: 'Jose Reyes', action: 'Time In', time: '7:55 AM', status: 'on-time' },
    { id: 4, name: 'Maria Santos', action: 'Time In', time: '8:00 AM', status: 'on-time' },
    { id: 5, name: 'Juan Dela Cruz', action: 'OT Request', time: '7:30 AM', status: 'pending' },
];

const pendingRequests = [
    { id: 1, name: 'Juan Dela Cruz', type: 'Overtime', date: 'Jan 20, 2026', hours: 3 },
    { id: 2, name: 'Maria Garcia', type: 'Cash Advance', date: 'Jan 19, 2026', amount: 5000 },
    { id: 3, name: 'Pedro Santos', type: 'Bale', date: 'Jan 18, 2026', amount: 3000 },
];

export default function DashboardPage() {
    const { user, hasPermission } = useAuth();
    const isAdmin = hasPermission(['super_admin', 'admin', 'supervisor']);

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Welcome Banner */}
            <div className="card bg-gradient-to-r from-tgp-red/20 to-tgp-blue/10 border-tgp-red/30">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-foreground mb-1">
                            Good morning, {user?.firstName}! 👋
                        </h2>
                        <p className="text-foreground-muted">
                            Here's what's happening with your team today.
                        </p>
                    </div>
                    <button className="btn-primary flex items-center gap-2 w-fit">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Clock In Now
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            {isAdmin && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Total Employees"
                        value={mockStats.totalEmployees}
                        icon={
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        }
                        color="blue"
                    />
                    <StatCard
                        title="Present Today"
                        value={mockStats.presentToday}
                        subtitle={`${mockStats.attendanceRate}% attendance`}
                        icon={
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        }
                        color="green"
                    />
                    <StatCard
                        title="Late Today"
                        value={mockStats.lateToday}
                        icon={
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        }
                        color="orange"
                    />
                    <StatCard
                        title="Pending Requests"
                        value={mockStats.pendingRequests}
                        icon={
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        }
                        color="purple"
                    />
                </div>
            )}

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-foreground">Recent Activity</h3>
                        <button className="text-sm text-tgp-red hover:underline">View All</button>
                    </div>
                    <div className="space-y-3">
                        {recentActivity.map((activity) => (
                            <div
                                key={activity.id}
                                className="flex items-center justify-between p-3 rounded-lg bg-background-secondary hover:bg-background-tertiary transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-tgp-red to-tgp-blue flex items-center justify-center">
                                        <span className="text-white text-sm font-medium">
                                            {activity.name.split(' ').map(n => n[0]).join('')}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-medium text-foreground">{activity.name}</p>
                                        <p className="text-sm text-foreground-muted">{activity.action}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-foreground-muted">{activity.time}</p>
                                    <span className={`badge text-xs ${activity.status === 'on-time' ? 'badge-success' :
                                            activity.status === 'late' ? 'badge-warning' : 'badge-info'
                                        }`}>
                                        {activity.status === 'on-time' ? 'On Time' :
                                            activity.status === 'late' ? 'Late' : 'Pending'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Pending Requests (Admin only) */}
                {isAdmin && (
                    <div className="card">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-foreground">Pending Requests</h3>
                            <button className="text-sm text-tgp-red hover:underline">View All</button>
                        </div>
                        <div className="space-y-3">
                            {pendingRequests.map((request) => (
                                <div
                                    key={request.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-background-secondary hover:bg-background-tertiary transition-colors"
                                >
                                    <div>
                                        <p className="font-medium text-foreground">{request.name}</p>
                                        <p className="text-sm text-foreground-muted">
                                            {request.type} • {request.date}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-foreground font-medium">
                                            {request.hours ? `${request.hours} hrs` : `₱${request.amount?.toLocaleString()}`}
                                        </span>
                                        <button className="p-2 rounded-lg bg-tgp-red/10 text-tgp-red hover:bg-tgp-red/20 transition-colors">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </button>
                                        <button className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Quick Actions for Employees */}
                {!isAdmin && (
                    <div className="card">
                        <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
                        <div className="grid grid-cols-2 gap-3">
                            <button className="p-4 rounded-lg bg-background-secondary hover:bg-background-tertiary border border-border hover:border-tgp-red transition-all text-left">
                                <svg className="w-8 h-8 text-tgp-red mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="font-medium text-foreground">Request OT</p>
                                <p className="text-sm text-foreground-muted">Submit overtime request</p>
                            </button>
                            <button className="p-4 rounded-lg bg-background-secondary hover:bg-background-tertiary border border-border hover:border-tgp-blue transition-all text-left">
                                <svg className="w-8 h-8 text-tgp-blue mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <p className="font-medium text-foreground">Cash Advance</p>
                                <p className="text-sm text-foreground-muted">Request cash advance</p>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Payroll Summary (Admin only) */}
            {isAdmin && (
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-foreground">Payroll Summary</h3>
                        <select className="input w-auto bg-background-secondary">
                            <option>January 2026</option>
                            <option>December 2025</option>
                            <option>November 2025</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 rounded-lg bg-background-secondary">
                            <p className="text-sm text-foreground-muted mb-1">Total Payroll</p>
                            <p className="text-2xl font-bold text-foreground">₱{mockStats.totalPayroll.toLocaleString()}</p>
                        </div>
                        <div className="p-4 rounded-lg bg-background-secondary">
                            <p className="text-sm text-foreground-muted mb-1">Overtime Pay</p>
                            <p className="text-2xl font-bold text-tgp-blue">₱125,000</p>
                        </div>
                        <div className="p-4 rounded-lg bg-background-secondary">
                            <p className="text-sm text-foreground-muted mb-1">Deductions</p>
                            <p className="text-2xl font-bold text-red-400">₱285,000</p>
                        </div>
                        <div className="p-4 rounded-lg bg-background-secondary">
                            <p className="text-sm text-foreground-muted mb-1">Net Payroll</p>
                            <p className="text-2xl font-bold text-tgp-red">₱2,690,000</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Stat Card Component
interface StatCardProps {
    title: string;
    value: number;
    subtitle?: string;
    icon: React.ReactNode;
    color: 'blue' | 'green' | 'orange' | 'purple';
}

function StatCard({ title, value, subtitle, icon, color }: StatCardProps) {
    const colorClasses = {
        blue: 'bg-blue-500/20 text-blue-400',
        green: 'bg-tgp-red/20 text-tgp-red',
        orange: 'bg-tgp-blue/20 text-tgp-blue',
        purple: 'bg-purple-500/20 text-purple-400',
    };

    return (
        <div className="card hover:scale-105 transition-transform">
            <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
                    {icon}
                </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
            <p className="text-sm text-foreground-muted">{title}</p>
            {subtitle && <p className="text-xs text-tgp-red mt-1">{subtitle}</p>}
        </div>
    );
}
