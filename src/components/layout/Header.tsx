'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
    onMenuClick: () => void;
    title: string;
}

// Mock pending requests for notifications
const mockPendingRequests = [
    { id: 1, name: 'Juan Dela Cruz', type: 'overtime', detail: '3 hours OT', time: '2 min ago' },
    { id: 2, name: 'Maria Garcia', type: 'cash_advance', detail: '₱5,000', time: '15 min ago' },
    { id: 3, name: 'Pedro Santos', type: 'salary_loan', detail: '₱20,000 loan', time: '1 hour ago' },
    { id: 4, name: 'Ana Cruz', type: 'overtime', detail: '2 hours OT', time: '2 hours ago' },
];

export default function Header({ onMenuClick, title }: HeaderProps) {
    const [showNotifications, setShowNotifications] = useState(false);
    const { hasPermission } = useAuth();
    const isAdmin = hasPermission(['super_admin', 'admin']);

    const currentDate = new Date().toLocaleDateString('en-PH', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const pendingCount = mockPendingRequests.length;

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'overtime': return '⏰';
            case 'cash_advance': return '💵';
            case 'salary_loan': return '🏦';
            default: return '📋';
        }
    };

    return (
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
            <div className="flex items-center justify-between px-4 py-3 lg:px-6">
                {/* Left side */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={onMenuClick}
                        className="lg:hidden p-2 rounded-lg hover:bg-background-tertiary transition-colors"
                    >
                        <svg className="w-6 h-6 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-foreground">{title}</h1>
                        <p className="text-sm text-foreground-muted hidden sm:block">{currentDate}</p>
                    </div>
                </div>

                {/* Right side */}
                <div className="flex items-center gap-3">
                    {/* Notifications - Enhanced for Admin */}
                    <div className="relative">
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="relative p-2 rounded-lg hover:bg-background-tertiary transition-colors"
                        >
                            <svg className="w-6 h-6 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {pendingCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-tgp-red text-white text-xs font-bold rounded-full flex items-center justify-center">
                                    {pendingCount}
                                </span>
                            )}
                        </button>

                        {/* Notification Dropdown */}
                        {showNotifications && (
                            <>
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setShowNotifications(false)}
                                />
                                <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden animate-fade-in">
                                    <div className="p-4 border-b border-border bg-background-secondary">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-semibold text-foreground">Notifications</h3>
                                            {isAdmin && pendingCount > 0 && (
                                                <span className="badge badge-warning text-xs">
                                                    {pendingCount} pending approval
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="max-h-80 overflow-y-auto">
                                        {isAdmin ? (
                                            // Admin view - pending requests to approve
                                            mockPendingRequests.map((request) => (
                                                <div
                                                    key={request.id}
                                                    className="p-3 border-b border-border/50 hover:bg-background-secondary transition-colors"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-tgp-red to-tgp-blue flex items-center justify-center flex-shrink-0">
                                                            <span className="text-white text-xs font-medium">
                                                                {request.name.split(' ').map(n => n[0]).join('')}
                                                            </span>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-medium text-foreground text-sm">{request.name}</p>
                                                            <p className="text-xs text-foreground-muted">
                                                                {getTypeIcon(request.type)} {request.detail}
                                                            </p>
                                                            <p className="text-xs text-foreground-muted mt-1">{request.time}</p>
                                                        </div>
                                                        <div className="flex gap-1">
                                                            <button className="p-1.5 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                            </button>
                                                            <button className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            // Employee view - their own notifications
                                            <div className="p-4 text-center text-foreground-muted">
                                                <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                                </svg>
                                                <p className="text-sm">No new notifications</p>
                                            </div>
                                        )}
                                    </div>

                                    {isAdmin && pendingCount > 0 && (
                                        <Link
                                            href="/requests"
                                            onClick={() => setShowNotifications(false)}
                                            className="block p-3 text-center text-sm font-medium text-tgp-red hover:bg-background-secondary transition-colors border-t border-border"
                                        >
                                            View all requests →
                                        </Link>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Quick actions */}
                    <button className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg bg-tgp-red/10 text-tgp-red hover:bg-tgp-red/20 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm font-medium">Time In</span>
                    </button>
                </div>
            </div>
        </header>
    );
}
