'use client';

import { useState } from 'react';

interface SettingsSection {
    id: string;
    title: string;
    icon: React.ReactNode;
}

const sections: SettingsSection[] = [
    { id: 'payroll', title: 'Payroll Settings', icon: '💰' },
    { id: 'schedule', title: 'Work Schedule', icon: '📅' },
    { id: 'policies', title: 'Policies', icon: '📋' },
    { id: 'system', title: 'System', icon: '⚙️' },
];

export default function SettingsPage() {
    const [activeSection, setActiveSection] = useState('payroll');
    const [overtimeRate, setOvertimeRate] = useState(125);
    const [nightDiffRate, setNightDiffRate] = useState(110);
    const [graceMinutes, setGraceMinutes] = useState(15);
    const [maxCashAdvance, setMaxCashAdvance] = useState(10000);
    const [workStart, setWorkStart] = useState('08:00');
    const [workEnd, setWorkEnd] = useState('17:00');
    const [breakDuration, setBreakDuration] = useState(60);

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-bold text-foreground">Settings</h2>
                <p className="text-foreground-muted">Configure system settings and policies</p>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                {/* Sidebar Navigation */}
                <div className="lg:col-span-1">
                    <div className="card p-2">
                        <nav className="space-y-1">
                            {sections.map((section) => (
                                <button
                                    key={section.id}
                                    onClick={() => setActiveSection(section.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeSection === section.id
                                        ? 'bg-tgp-red/20 text-tgp-red'
                                        : 'text-foreground-muted hover:bg-background-tertiary hover:text-foreground'
                                        }`}
                                >
                                    <span className="text-xl">{section.icon}</span>
                                    <span className="font-medium">{section.title}</span>
                                </button>
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Settings Content */}
                <div className="lg:col-span-3 space-y-6">
                    {activeSection === 'payroll' && (
                        <>
                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Overtime & Premium Pay</h3>
                                <div className="space-y-4">
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-sm font-medium text-foreground">Overtime Rate</label>
                                            <span className="text-tgp-red font-bold">{overtimeRate}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="100"
                                            max="200"
                                            value={overtimeRate}
                                            onChange={(e) => setOvertimeRate(Number(e.target.value))}
                                            className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-tgp-red"
                                        />
                                        <p className="text-xs text-foreground-muted mt-1">
                                            Employees will receive {overtimeRate}% of their regular rate for overtime work
                                        </p>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-sm font-medium text-foreground">Night Differential Rate</label>
                                            <span className="text-tgp-blue font-bold">{nightDiffRate}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="100"
                                            max="150"
                                            value={nightDiffRate}
                                            onChange={(e) => setNightDiffRate(Number(e.target.value))}
                                            className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-tgp-blue"
                                        />
                                        <p className="text-xs text-foreground-muted mt-1">
                                            Applied for work between 10:00 PM and 6:00 AM
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Cash Advance Limits</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">
                                            Maximum Cash Advance (Regular)
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted">₱</span>
                                            <input
                                                type="number"
                                                value={maxCashAdvance}
                                                onChange={(e) => setMaxCashAdvance(Number(e.target.value))}
                                                className="input pl-8"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">
                                            Maximum Cash Advance (Contractual)
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted">₱</span>
                                            <input
                                                type="number"
                                                defaultValue={5000}
                                                className="input pl-8"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Pay Period</h3>
                                <div className="flex flex-wrap gap-2">
                                    {['Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly'].map((period) => (
                                        <button
                                            key={period}
                                            className={`px-4 py-2 rounded-lg border transition-colors ${period === 'Semi-Monthly'
                                                ? 'border-tgp-red bg-tgp-red/10 text-tgp-red'
                                                : 'border-border hover:border-tgp-red/50'
                                                }`}
                                        >
                                            {period}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-foreground-muted mt-2">
                                    Current: Payroll runs on the 15th and 30th of each month
                                </p>
                            </div>
                        </>
                    )}

                    {activeSection === 'schedule' && (
                        <>
                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Default Work Schedule</h3>
                                <div className="grid md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Start Time</label>
                                        <input
                                            type="time"
                                            value={workStart}
                                            onChange={(e) => setWorkStart(e.target.value)}
                                            className="input"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">End Time</label>
                                        <input
                                            type="time"
                                            value={workEnd}
                                            onChange={(e) => setWorkEnd(e.target.value)}
                                            className="input"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Break (minutes)</label>
                                        <input
                                            type="number"
                                            value={breakDuration}
                                            onChange={(e) => setBreakDuration(Number(e.target.value))}
                                            className="input"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Attendance Policies</h3>
                                <div className="space-y-4">
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-sm font-medium text-foreground">Grace Period for Late</label>
                                            <span className="text-foreground font-bold">{graceMinutes} min</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="30"
                                            value={graceMinutes}
                                            onChange={(e) => setGraceMinutes(Number(e.target.value))}
                                            className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-tgp-red"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
                                        <div>
                                            <p className="font-medium text-foreground">Require Manual Entry Approval</p>
                                            <p className="text-sm text-foreground-muted">Manual time entries need supervisor approval</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" defaultChecked className="sr-only peer" />
                                            <div className="w-11 h-6 bg-background-tertiary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tgp-red"></div>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Working Days</h3>
                                <div className="flex flex-wrap gap-2">
                                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                                        <button
                                            key={day}
                                            className={`w-12 h-12 rounded-lg border font-medium transition-colors ${index >= 1 && index <= 5
                                                ? 'border-tgp-red bg-tgp-red/10 text-tgp-red'
                                                : 'border-border text-foreground-muted hover:border-tgp-red/50'
                                                }`}
                                        >
                                            {day}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {activeSection === 'policies' && (
                        <>
                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Leave Policies</h3>
                                <div className="space-y-4">
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="p-4 rounded-lg bg-background-secondary">
                                            <p className="text-sm text-foreground-muted mb-1">Vacation Leave (Regular)</p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-bold text-foreground">15</span>
                                                <span className="text-foreground-muted">days/year</span>
                                            </div>
                                        </div>
                                        <div className="p-4 rounded-lg bg-background-secondary">
                                            <p className="text-sm text-foreground-muted mb-1">Sick Leave (Regular)</p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-bold text-foreground">15</span>
                                                <span className="text-foreground-muted">days/year</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Deductions</h3>
                                <div className="space-y-3">
                                    {[
                                        { name: 'SSS', enabled: true },
                                        { name: 'PhilHealth', enabled: true },
                                        { name: 'Pag-IBIG', enabled: true },
                                        { name: 'Tax (BIR)', enabled: true },
                                    ].map((deduction) => (
                                        <div key={deduction.name} className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
                                            <p className="font-medium text-foreground">{deduction.name}</p>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input type="checkbox" defaultChecked={deduction.enabled} className="sr-only peer" />
                                                <div className="w-11 h-6 bg-background-tertiary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tgp-red"></div>
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {activeSection === 'system' && (
                        <>
                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Company Information</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Company Name</label>
                                        <input type="text" defaultValue="The Generics Pharmacy" className="input" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground-muted mb-2">Branch</label>
                                        <input type="text" defaultValue="Main Branch - Makati" className="input" />
                                    </div>
                                </div>
                            </div>

                            <div className="card">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Biometric Settings</h3>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
                                        <div>
                                            <p className="font-medium text-foreground">Enable Biometric Attendance</p>
                                            <p className="text-sm text-foreground-muted">Use fingerprint scanner for time-in/out</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" defaultChecked className="sr-only peer" />
                                            <div className="w-11 h-6 bg-background-tertiary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tgp-red"></div>
                                        </label>
                                    </div>
                                    <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
                                        <div>
                                            <p className="font-medium text-foreground">Allow Manual Fallback</p>
                                            <p className="text-sm text-foreground-muted">Enable manual entry when biometrics unavailable</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" defaultChecked className="sr-only peer" />
                                            <div className="w-11 h-6 bg-background-tertiary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tgp-red"></div>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Save Button */}
                    <div className="flex justify-end">
                        <button className="btn-primary">
                            Save Changes
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
