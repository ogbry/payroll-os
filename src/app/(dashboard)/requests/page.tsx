'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

type RequestTab = 'all' | 'overtime' | 'cash_advance' | 'salary_loan';
type RequestType = 'overtime' | 'cash_advance' | 'salary_loan';
type RequestStatus = 'pending' | 'approved' | 'rejected';

interface RequestItem {
    id: number;
    name: string;
    type: RequestType;
    date: string;
    hours?: number;
    amount?: number;
    reason?: string;
    purpose?: string;
    loanTerm?: number;
    interestRate?: number;
    status: RequestStatus;
    createdAt: string;
}

const mockRequests: RequestItem[] = [
    { id: 1, name: 'Juan Dela Cruz', type: 'overtime', date: 'Jan 20, 2026', hours: 3, reason: 'Inventory count', status: 'pending', createdAt: 'Jan 19, 2026' },
    { id: 2, name: 'Maria Garcia', type: 'cash_advance', date: 'Jan 19, 2026', amount: 5000, purpose: 'Medical emergency', status: 'pending', createdAt: 'Jan 18, 2026' },
    { id: 3, name: 'Pedro Santos', type: 'salary_loan', date: 'Jan 18, 2026', amount: 20000, purpose: 'Home repair', loanTerm: 6, interestRate: 1, status: 'pending', createdAt: 'Jan 17, 2026' },
    { id: 4, name: 'Ana Cruz', type: 'overtime', date: 'Jan 17, 2026', hours: 2, reason: 'Month-end closing', status: 'approved', createdAt: 'Jan 16, 2026' },
    { id: 5, name: 'Jose Reyes', type: 'salary_loan', date: 'Jan 16, 2026', amount: 15000, purpose: 'Tuition fee', loanTerm: 3, interestRate: 1, status: 'approved', createdAt: 'Jan 14, 2026' },
    { id: 6, name: 'Liza Mendoza', type: 'cash_advance', date: 'Jan 15, 2026', amount: 3000, purpose: 'Bale', status: 'rejected', createdAt: 'Jan 13, 2026' },
];

export default function RequestsPage() {
    const [activeTab, setActiveTab] = useState<RequestTab>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [requestType, setRequestType] = useState<RequestType>('overtime');
    const { hasPermission } = useAuth();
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

    const getTypeBadge = (type: RequestType) => {
        switch (type) {
            case 'overtime':
                return { class: 'badge-info', label: '⏰ Overtime' };
            case 'cash_advance':
                return { class: 'badge-warning', label: '💵 Cash Advance' };
            case 'salary_loan':
                return { class: 'badge-success', label: '🏦 Salary Loan' };
        }
    };

    const getRequestDetails = (request: RequestItem) => {
        if (request.type === 'overtime') {
            return `${request.hours} hours - ${request.reason}`;
        } else if (request.type === 'salary_loan') {
            return `₱${request.amount?.toLocaleString()} (${request.loanTerm} months) - ${request.purpose}`;
        } else {
            return `₱${request.amount?.toLocaleString()} - ${request.purpose}`;
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Requests</h2>
                    <p className="text-foreground-muted">Manage overtime, cash advance, and salary loan requests</p>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card bg-gradient-to-r from-amber-500/10 to-transparent border-amber-500/30">
                    <p className="text-sm text-foreground-muted">Pending</p>
                    <p className="text-3xl font-bold text-amber-500">12</p>
                </div>
                <div className="card bg-gradient-to-r from-green-500/10 to-transparent border-green-500/30">
                    <p className="text-sm text-foreground-muted">Approved</p>
                    <p className="text-3xl font-bold text-green-500">45</p>
                </div>
                <div className="card bg-gradient-to-r from-red-500/10 to-transparent border-red-500/30">
                    <p className="text-sm text-foreground-muted">Rejected</p>
                    <p className="text-3xl font-bold text-red-400">8</p>
                </div>
                <div className="card bg-gradient-to-r from-tgp-blue/10 to-transparent border-tgp-blue/30">
                    <p className="text-sm text-foreground-muted">Active Loans</p>
                    <p className="text-3xl font-bold text-tgp-blue">5</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-1 p-1 bg-background-secondary rounded-lg w-fit">
                {[
                    { id: 'all' as RequestTab, label: 'All' },
                    { id: 'overtime' as RequestTab, label: 'Overtime' },
                    { id: 'cash_advance' as RequestTab, label: 'Cash Advance' },
                    { id: 'salary_loan' as RequestTab, label: 'Salary Loan' },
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
                            {filteredRequests.map((request) => {
                                const typeBadge = getTypeBadge(request.type);
                                return (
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
                                            <span className={`badge text-xs ${typeBadge.class}`}>
                                                {typeBadge.label}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-foreground">
                                            {getRequestDetails(request)}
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
                                                        <button className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors">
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
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* New Request Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fade-in">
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
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            <button
                                onClick={() => setRequestType('overtime')}
                                className={`px-3 py-3 rounded-lg border transition-all ${requestType === 'overtime'
                                    ? 'border-tgp-blue bg-tgp-blue/10'
                                    : 'border-border hover:border-tgp-blue/50'
                                    }`}
                            >
                                <p className="text-xl mb-1">⏰</p>
                                <p className="font-medium text-foreground text-sm">Overtime</p>
                            </button>
                            <button
                                onClick={() => setRequestType('cash_advance')}
                                className={`px-3 py-3 rounded-lg border transition-all ${requestType === 'cash_advance'
                                    ? 'border-amber-500 bg-amber-500/10'
                                    : 'border-border hover:border-amber-500/50'
                                    }`}
                            >
                                <p className="text-xl mb-1">💵</p>
                                <p className="font-medium text-foreground text-sm">Cash Advance</p>
                            </button>
                            <button
                                onClick={() => setRequestType('salary_loan')}
                                className={`px-3 py-3 rounded-lg border transition-all ${requestType === 'salary_loan'
                                    ? 'border-green-500 bg-green-500/10'
                                    : 'border-border hover:border-green-500/50'
                                    }`}
                            >
                                <p className="text-xl mb-1">🏦</p>
                                <p className="font-medium text-foreground text-sm">Salary Loan</p>
                            </button>
                        </div>

                        {/* Form Fields */}
                        <form className="space-y-4">
                            {requestType === 'overtime' && (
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
                            )}

                            {requestType === 'cash_advance' && (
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

                            {requestType === 'salary_loan' && (
                                <>
                                    <div className="p-3 rounded-lg bg-tgp-blue/10 border border-tgp-blue/30">
                                        <p className="text-sm text-tgp-blue font-medium">💡 Salary Loan Information</p>
                                        <p className="text-xs text-foreground-muted mt-1">
                                            Salary loans are deducted monthly from your payroll. Maximum loan amount is based on your employment tenure and salary.
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Loan Amount (₱)</label>
                                        <input type="number" placeholder="Enter loan amount" className="input" />
                                        <p className="text-xs text-foreground-muted mt-1">Maximum: ₱50,000 (based on your salary)</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Loan Term (Months)</label>
                                        <select className="input">
                                            <option value="3">3 months</option>
                                            <option value="6">6 months</option>
                                            <option value="9">9 months</option>
                                            <option value="12">12 months</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Purpose</label>
                                        <select className="input">
                                            <option>Medical / Health</option>
                                            <option>Education / Tuition</option>
                                            <option>Home Improvement</option>
                                            <option>Emergency</option>
                                            <option>Personal Use</option>
                                            <option>Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Additional Notes</label>
                                        <textarea placeholder="Any additional details about your loan request..." className="input min-h-[60px]" />
                                    </div>

                                    {/* Loan Preview */}
                                    <div className="p-4 rounded-lg bg-background-tertiary space-y-2">
                                        <p className="font-medium text-foreground">Loan Preview</p>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-foreground-muted">Interest Rate:</span>
                                            <span className="text-foreground">1% per month</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-foreground-muted">Monthly Deduction:</span>
                                            <span className="text-foreground font-medium">₱0.00</span>
                                        </div>
                                        <div className="flex justify-between text-sm border-t border-border pt-2 mt-2">
                                            <span className="text-foreground-muted">Total Payable:</span>
                                            <span className="text-tgp-red font-bold">₱0.00</span>
                                        </div>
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
