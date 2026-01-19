'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

type RequestTab = 'all' | 'overtime' | 'cash_advance';
type RequestStatus = 'pending' | 'approved' | 'rejected';

const mockRequests = [
    { id: 1, name: 'Juan Dela Cruz', type: 'overtime', date: 'Jan 20, 2026', hours: 3, reason: 'Inventory count', status: 'pending' as RequestStatus, createdAt: 'Jan 19, 2026' },
    { id: 2, name: 'Maria Garcia', type: 'cash_advance', date: 'Jan 19, 2026', amount: 5000, purpose: 'Medical emergency', status: 'pending' as RequestStatus, createdAt: 'Jan 18, 2026' },
    { id: 3, name: 'Pedro Santos', type: 'cash_advance', date: 'Jan 18, 2026', amount: 3000, purpose: 'Tuition fee', status: 'approved' as RequestStatus, createdAt: 'Jan 15, 2026' },
    { id: 4, name: 'Ana Cruz', type: 'overtime', date: 'Jan 17, 2026', hours: 2, reason: 'Month-end closing', status: 'approved' as RequestStatus, createdAt: 'Jan 16, 2026' },
    { id: 5, name: 'Jose Reyes', type: 'cash_advance', date: 'Jan 16, 2026', amount: 2000, purpose: 'Bale', status: 'rejected' as RequestStatus, createdAt: 'Jan 14, 2026' },
];

export default function RequestsPage() {
    const [activeTab, setActiveTab] = useState<RequestTab>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [requestType, setRequestType] = useState<'overtime' | 'cash_advance'>('overtime');
    const { user, hasPermission } = useAuth();
    const isAdmin = hasPermission(['super_admin', 'admin', 'supervisor']);

    const filteredRequests = mockRequests.filter(r =>
        activeTab === 'all' || r.type === activeTab
    );

    const getStatusBadge = (status: RequestStatus) => {
        const styles = {
            pending: 'badge-warning',
            approved: 'badge-success',
            rejected: 'badge-error',
        };
        return styles[status];
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Requests</h2>
                    <p className="text-foreground-muted">Manage overtime and cash advance requests</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="btn-primary flex items-center gap-2 w-fit"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Request
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-4">
                <div className="card bg-gradient-to-r from-tgp-blue/10 to-transparent border-tgp-blue/30">
                    <p className="text-sm text-foreground-muted">Pending</p>
                    <p className="text-3xl font-bold text-tgp-blue">12</p>
                </div>
                <div className="card bg-gradient-to-r from-tgp-red/10 to-transparent border-tgp-red/30">
                    <p className="text-sm text-foreground-muted">Approved</p>
                    <p className="text-3xl font-bold text-tgp-red">45</p>
                </div>
                <div className="card bg-gradient-to-r from-red-500/10 to-transparent border-red-500/30">
                    <p className="text-sm text-foreground-muted">Rejected</p>
                    <p className="text-3xl font-bold text-red-400">8</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-background-secondary rounded-lg w-fit">
                {[
                    { id: 'all' as RequestTab, label: 'All Requests' },
                    { id: 'overtime' as RequestTab, label: 'Overtime' },
                    { id: 'cash_advance' as RequestTab, label: 'Cash Advance / Bale' },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id
                                ? 'bg-tgp-red text-white'
                                : 'text-foreground-muted hover:text-foreground'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Requests Table */}
            <div className="card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border">
                                <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Employee</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Type</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Details</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Date</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Status</th>
                                {isAdmin && <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRequests.map((request) => (
                                <tr key={request.id} className="border-b border-border/50 hover:bg-background-secondary transition-colors">
                                    <td className="py-3 px-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-tgp-red to-tgp-blue flex items-center justify-center">
                                                <span className="text-white text-xs font-medium">
                                                    {request.name.split(' ').map(n => n[0]).join('')}
                                                </span>
                                            </div>
                                            <span className="font-medium text-foreground">{request.name}</span>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        <span className={`badge text-xs ${request.type === 'overtime' ? 'badge-info' : 'badge-warning'
                                            }`}>
                                            {request.type === 'overtime' ? '⏰ Overtime' : '💰 Cash Advance'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-foreground">
                                        {request.hours ? (
                                            <span>{request.hours} hours - {request.reason}</span>
                                        ) : (
                                            <span>₱{request.amount?.toLocaleString()} - {request.purpose}</span>
                                        )}
                                    </td>
                                    <td className="py-3 px-4 text-foreground-muted">{request.date}</td>
                                    <td className="py-3 px-4">
                                        <span className={`badge text-xs ${getStatusBadge(request.status)}`}>
                                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                                        </span>
                                    </td>
                                    {isAdmin && (
                                        <td className="py-3 px-4">
                                            {request.status === 'pending' ? (
                                                <div className="flex items-center gap-2">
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
                                            ) : (
                                                <span className="text-foreground-muted text-sm">—</span>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* New Request Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="card w-full max-w-md animate-fade-in">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-foreground">New Request</h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 rounded-lg hover:bg-background-tertiary transition-colors"
                            >
                                <svg className="w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Request Type Toggle */}
                        <div className="flex gap-2 mb-4">
                            <button
                                onClick={() => setRequestType('overtime')}
                                className={`flex-1 px-4 py-3 rounded-lg border transition-all ${requestType === 'overtime'
                                        ? 'border-tgp-red bg-tgp-red/10'
                                        : 'border-border hover:border-tgp-red/50'
                                    }`}
                            >
                                <p className="font-medium text-foreground">⏰ Overtime</p>
                                <p className="text-xs text-foreground-muted">Request additional hours</p>
                            </button>
                            <button
                                onClick={() => setRequestType('cash_advance')}
                                className={`flex-1 px-4 py-3 rounded-lg border transition-all ${requestType === 'cash_advance'
                                        ? 'border-tgp-blue bg-tgp-blue/10'
                                        : 'border-border hover:border-tgp-blue/50'
                                    }`}
                            >
                                <p className="font-medium text-foreground">💰 Cash Advance</p>
                                <p className="text-xs text-foreground-muted">Request salary advance</p>
                            </button>
                        </div>

                        {/* Form Fields */}
                        <form className="space-y-4">
                            {requestType === 'overtime' ? (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Date</label>
                                        <input type="date" className="input" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Hours</label>
                                        <input type="number" placeholder="Number of hours" className="input" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Reason</label>
                                        <textarea placeholder="Why do you need overtime?" className="input min-h-[80px]" />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Amount (₱)</label>
                                        <input type="number" placeholder="Enter amount" className="input" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Purpose</label>
                                        <textarea placeholder="What is the cash advance for?" className="input min-h-[80px]" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Payback Period</label>
                                        <select className="input">
                                            <option>1 pay period</option>
                                            <option>2 pay periods</option>
                                            <option>3 pay periods</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary flex-1">
                                    Submit Request
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
