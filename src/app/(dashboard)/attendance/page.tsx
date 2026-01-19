'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

type InputMethod = 'biometric' | 'manual';

const mockAttendanceLog = [
    { id: 1, name: 'Ana Cruz', employeeId: 'TGP-0004', timeIn: '8:02 AM', timeOut: null, method: 'biometric', status: 'present' },
    { id: 2, name: 'Pedro Garcia', employeeId: 'TGP-0005', timeIn: '8:15 AM', timeOut: null, method: 'manual', status: 'late' },
    { id: 3, name: 'Jose Reyes', employeeId: 'TGP-0003', timeIn: '7:55 AM', timeOut: null, method: 'biometric', status: 'present' },
    { id: 4, name: 'Maria Santos', employeeId: 'TGP-0002', timeIn: '8:00 AM', timeOut: null, method: 'biometric', status: 'present' },
    { id: 5, name: 'Bryan Alfuente', employeeId: 'TGP-0001', timeIn: '7:45 AM', timeOut: null, method: 'biometric', status: 'present' },
];

export default function AttendancePage() {
    const [inputMethod, setInputMethod] = useState<InputMethod>('biometric');
    const [isScanning, setIsScanning] = useState(false);
    const [scanComplete, setScanComplete] = useState(false);
    const [manualEmployeeId, setManualEmployeeId] = useState('');
    const { user, hasPermission } = useAuth();
    const isAdmin = hasPermission(['super_admin', 'admin', 'supervisor']);

    const handleBiometricScan = () => {
        setIsScanning(true);
        setScanComplete(false);

        // Simulate scanning process
        setTimeout(() => {
            setIsScanning(false);
            setScanComplete(true);

            // Reset after showing success
            setTimeout(() => setScanComplete(false), 3000);
        }, 2000);
    };

    const handleManualTimeIn = (e: React.FormEvent) => {
        e.preventDefault();
        // Handle manual time in
        alert(`Time In recorded for: ${manualEmployeeId}`);
        setManualEmployeeId('');
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Attendance</h2>
                    <p className="text-foreground-muted">Record and monitor employee attendance</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-foreground-muted">Input Method:</span>
                    <div className="flex rounded-lg overflow-hidden border border-border">
                        <button
                            onClick={() => setInputMethod('biometric')}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${inputMethod === 'biometric'
                                    ? 'bg-tgp-red text-white'
                                    : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'
                                }`}
                        >
                            🔐 Biometric
                        </button>
                        <button
                            onClick={() => setInputMethod('manual')}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${inputMethod === 'manual'
                                    ? 'bg-tgp-blue text-white'
                                    : 'bg-background-secondary text-foreground-muted hover:bg-background-tertiary'
                                }`}
                        >
                            ✏️ Manual
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Time Recording Section */}
                <div className="lg:col-span-1">
                    <div className="card">
                        <h3 className="text-lg font-semibold text-foreground mb-4">
                            {inputMethod === 'biometric' ? 'Biometric Scanner' : 'Manual Entry'}
                        </h3>

                        {inputMethod === 'biometric' ? (
                            // Biometric Scanner UI
                            <div className="flex flex-col items-center">
                                <div
                                    className={`relative w-48 h-48 rounded-full bg-background-secondary border-4 transition-all duration-500 flex items-center justify-center cursor-pointer ${isScanning ? 'border-tgp-blue animate-pulse' :
                                            scanComplete ? 'border-tgp-red' : 'border-border hover:border-tgp-red'
                                        }`}
                                    onClick={!isScanning ? handleBiometricScan : undefined}
                                >
                                    {/* Fingerprint Icon */}
                                    <svg
                                        className={`w-24 h-24 transition-colors ${isScanning ? 'text-tgp-blue' :
                                                scanComplete ? 'text-tgp-red' : 'text-foreground-muted'
                                            }`}
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path d="M17.81 4.47c-.08 0-.16-.02-.23-.06C15.66 3.42 14 3 12.01 3c-1.98 0-3.86.47-5.57 1.41-.24.13-.54.04-.68-.2-.13-.24-.04-.55.2-.68C7.82 2.52 9.86 2 12.01 2c2.13 0 3.99.47 6.03 1.52.25.13.34.43.21.67-.09.18-.26.28-.44.28zM3.5 9.72c-.1 0-.2-.03-.29-.09-.23-.16-.28-.47-.12-.7.99-1.4 2.25-2.5 3.75-3.27C9.98 4.04 14 4.03 17.15 5.65c1.5.77 2.76 1.86 3.75 3.25.16.22.11.54-.12.7-.23.16-.54.11-.7-.12-.9-1.26-2.04-2.25-3.39-2.94-2.87-1.47-6.54-1.47-9.4.01-1.36.7-2.5 1.7-3.4 2.96-.08.14-.23.21-.39.21zm6.25 12.07c-.13 0-.26-.05-.35-.15-.87-.87-1.34-1.43-2.01-2.64-.69-1.23-1.05-2.73-1.05-4.34 0-2.97 2.54-5.39 5.66-5.39s5.66 2.42 5.66 5.39c0 .28-.22.5-.5.5s-.5-.22-.5-.5c0-2.42-2.09-4.39-4.66-4.39-2.57 0-4.66 1.97-4.66 4.39 0 1.44.32 2.77.93 3.85.64 1.15 1.08 1.64 1.85 2.42.19.2.19.51 0 .71-.11.1-.24.15-.37.15zm7.17-1.85c-1.19 0-2.24-.3-3.1-.89-1.49-1.01-2.38-2.65-2.38-4.39 0-.28.22-.5.5-.5s.5.22.5.5c0 1.41.72 2.74 1.94 3.56.71.48 1.54.71 2.54.71.24 0 .64-.03 1.04-.1.27-.05.53.13.58.41.05.27-.13.53-.41.58-.57.11-1.07.12-1.21.12zM14.91 22c-.04 0-.09-.01-.13-.02-1.59-.44-2.63-1.03-3.72-2.1-1.4-1.39-2.17-3.24-2.17-5.22 0-1.62 1.38-2.94 3.08-2.94 1.7 0 3.08 1.32 3.08 2.94 0 1.07.93 1.94 2.08 1.94s2.08-.87 2.08-1.94c0-3.77-3.25-6.83-7.25-6.83-2.84 0-5.44 1.58-6.61 4.03-.39.81-.59 1.76-.59 2.8 0 .78.07 2.01.67 3.61.1.26-.03.55-.29.64-.26.1-.55-.04-.64-.29-.49-1.31-.73-2.61-.73-3.96 0-1.2.23-2.29.68-3.24 1.33-2.79 4.28-4.6 7.51-4.6 4.55 0 8.25 3.51 8.25 7.83 0 1.62-1.38 2.94-3.08 2.94s-3.08-1.32-3.08-2.94c0-1.07-.93-1.94-2.08-1.94s-2.08.87-2.08 1.94c0 1.71.66 3.31 1.87 4.51.95.94 1.86 1.46 3.27 1.85.27.07.42.35.35.61-.05.23-.26.38-.47.38z" />
                                    </svg>

                                    {/* Scanning animation */}
                                    {isScanning && (
                                        <div className="absolute inset-0 rounded-full border-4 border-tgp-blue opacity-50 animate-ping" />
                                    )}

                                    {/* Success checkmark */}
                                    {scanComplete && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-tgp-red/20 rounded-full">
                                            <svg className="w-16 h-16 text-tgp-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </div>
                                    )}
                                </div>

                                <p className={`mt-4 text-center font-medium ${isScanning ? 'text-tgp-blue' :
                                        scanComplete ? 'text-tgp-red' : 'text-foreground-muted'
                                    }`}>
                                    {isScanning ? 'Scanning fingerprint...' :
                                        scanComplete ? 'Time In recorded successfully!' :
                                            'Tap to scan fingerprint'}
                                </p>

                                {scanComplete && (
                                    <div className="mt-4 p-3 rounded-lg bg-tgp-red/10 border border-tgp-red/30 w-full">
                                        <p className="text-sm text-foreground-muted">Employee</p>
                                        <p className="font-semibold text-foreground">{user?.firstName} {user?.lastName}</p>
                                        <p className="text-sm text-tgp-red">Time In: {new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Manual Entry Form
                            <form onSubmit={handleManualTimeIn} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">
                                        Employee ID
                                    </label>
                                    <input
                                        type="text"
                                        value={manualEmployeeId}
                                        onChange={(e) => setManualEmployeeId(e.target.value)}
                                        placeholder="e.g., TGP-0001"
                                        className="input"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground-muted mb-2">
                                        Action
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button type="submit" className="btn-primary">
                                            Time In
                                        </button>
                                        <button type="button" className="btn-secondary">
                                            Time Out
                                        </button>
                                    </div>
                                </div>
                                <p className="text-xs text-foreground-muted text-center">
                                    Manual entry requires supervisor approval
                                </p>
                            </form>
                        )}
                    </div>

                    {/* Current Time */}
                    <div className="card mt-4">
                        <div className="text-center">
                            <p className="text-foreground-muted text-sm">Current Time</p>
                            <p className="text-3xl font-bold text-foreground font-mono">
                                <CurrentTime />
                            </p>
                            <p className="text-foreground-muted text-sm mt-1">
                                {new Date().toLocaleDateString('en-PH', {
                                    weekday: 'long',
                                    month: 'long',
                                    day: 'numeric',
                                    year: 'numeric'
                                })}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Attendance Log */}
                <div className="lg:col-span-2">
                    <div className="card">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-foreground">Today's Attendance</h3>
                            <div className="flex items-center gap-2">
                                <span className="badge badge-success">Present: 142</span>
                                <span className="badge badge-warning">Late: 8</span>
                                <span className="badge badge-error">Absent: 6</span>
                            </div>
                        </div>

                        {/* Search & Filter */}
                        <div className="flex flex-col sm:flex-row gap-3 mb-4">
                            <div className="flex-1 relative">
                                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search employee..."
                                    className="input pl-10"
                                />
                            </div>
                            <select className="input w-auto">
                                <option value="all">All Status</option>
                                <option value="present">Present</option>
                                <option value="late">Late</option>
                                <option value="absent">Absent</option>
                            </select>
                        </div>

                        {/* Attendance Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Employee</th>
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">ID</th>
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Time In</th>
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Time Out</th>
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Method</th>
                                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground-muted">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mockAttendanceLog.map((record) => (
                                        <tr key={record.id} className="border-b border-border/50 hover:bg-background-secondary transition-colors">
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-tgp-red to-tgp-blue flex items-center justify-center">
                                                        <span className="text-white text-xs font-medium">
                                                            {record.name.split(' ').map(n => n[0]).join('')}
                                                        </span>
                                                    </div>
                                                    <span className="font-medium text-foreground">{record.name}</span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-foreground-muted font-mono text-sm">{record.employeeId}</td>
                                            <td className="py-3 px-4 text-foreground">{record.timeIn}</td>
                                            <td className="py-3 px-4 text-foreground-muted">{record.timeOut || '—'}</td>
                                            <td className="py-3 px-4">
                                                <span className={`badge text-xs ${record.method === 'biometric' ? 'badge-success' : 'badge-warning'
                                                    }`}>
                                                    {record.method === 'biometric' ? '🔐 Biometric' : '✏️ Manual'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`badge text-xs ${record.status === 'present' ? 'badge-success' :
                                                        record.status === 'late' ? 'badge-warning' : 'badge-error'
                                                    }`}>
                                                    {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Current Time Component
function CurrentTime() {
    const [time, setTime] = useState(new Date());

    // Update time every second
    if (typeof window !== 'undefined') {
        setTimeout(() => setTime(new Date()), 1000);
    }

    return time.toLocaleTimeString('en-PH', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
}
