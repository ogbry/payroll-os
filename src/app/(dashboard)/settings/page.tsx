'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';

interface Settings {
  overtimeRatePercentage: number;
  nightDifferentialPercentage: number;
  maxCashAdvanceRegular: number;
  maxCashAdvanceContractual: number;
  maxSalaryLoan: number;
  salaryLoanInterestRate: number;
  payPeriod: string;
  workStartTime: string;
  workEndTime: string;
  breakDuration: number;
  graceMinutes: number;
  workingDays: string;
  vacationLeaveDaysRegular: number;
  sickLeaveDaysRegular: number;
  vacationLeaveDaysContractual: number;
  sickLeaveDaysContractual: number;
  sssEnabled: boolean;
  philhealthEnabled: boolean;
  pagibigEnabled: boolean;
  taxEnabled: boolean;
  biometricEnabled: boolean;
  manualEntryEnabled: boolean;
  manualEntryRequiresApproval: boolean;
  allowOvertimeRequests: boolean;
  allowCashAdvance: boolean;
  allowSalaryLoan: boolean;
  allowBale: boolean;
}

const defaultSettings: Settings = {
  overtimeRatePercentage: 125,
  nightDifferentialPercentage: 110,
  maxCashAdvanceRegular: 10000,
  maxCashAdvanceContractual: 5000,
  maxSalaryLoan: 50000,
  salaryLoanInterestRate: 1,
  payPeriod: 'semi_monthly',
  workStartTime: '08:00',
  workEndTime: '17:00',
  breakDuration: 60,
  graceMinutes: 15,
  workingDays: '[1,2,3,4,5]',
  vacationLeaveDaysRegular: 15,
  sickLeaveDaysRegular: 15,
  vacationLeaveDaysContractual: 0,
  sickLeaveDaysContractual: 0,
  sssEnabled: true,
  philhealthEnabled: true,
  pagibigEnabled: true,
  taxEnabled: true,
  biometricEnabled: true,
  manualEntryEnabled: true,
  manualEntryRequiresApproval: true,
  allowOvertimeRequests: true,
  allowCashAdvance: true,
  allowSalaryLoan: true,
  allowBale: true,
};

const sections = [
  { id: 'payroll', title: 'Payroll Settings', icon: '💰' },
  { id: 'schedule', title: 'Work Schedule', icon: '📅' },
  { id: 'policies', title: 'Policies', icon: '📋' },
  { id: 'system', title: 'System', icon: '⚙️' },
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const canEdit = ['super_admin', 'admin'].includes(session?.user?.role ?? '');

  const [activeSection, setActiveSection] = useState('payroll');
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [companyName, setCompanyName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) {
          // Strip DB-only fields before merging into state
          const { id: _id, companyId: _cid, createdAt: _ca, updatedAt: _ua, ...rest } = data.settings;
          setSettings({ ...defaultSettings, ...rest });
        }
        if (data.company) setCompanyName(data.company.name);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const set = (key: keyof Settings) => (val: any) => setSettings((prev) => ({ ...prev, [key]: val }));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Failed to save settings.', 'error');
      } else {
        toast('Settings saved successfully.', 'success');
      }
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-red border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Settings</h2>
          <p className="text-foreground-muted">Configure system settings and policies for {companyName}</p>
        </div>
        <div className="flex items-center gap-3">
          {canEdit ? (
            <button onClick={handleSave} disabled={isSaving} className={`btn-primary flex items-center gap-2 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          ) : (
            <span className="text-sm text-foreground-muted">View only — admin access required to save</span>
          )}
        </div>
      </div>

      {/* Mobile: horizontal scrollable tabs */}
      <div className="lg:hidden flex gap-1 bg-background-secondary p-1 rounded-xl overflow-x-auto">
        {sections.map((section) => (
          <button key={section.id} onClick={() => setActiveSection(section.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${activeSection === section.id ? 'bg-brand-red text-white' : 'text-foreground-muted hover:text-foreground hover:bg-background-tertiary'}`}>
            <span>{section.icon}</span>
            <span>{section.title}</span>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar Nav — desktop only */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="card p-2">
            <nav className="space-y-1">
              {sections.map((section) => (
                <button key={section.id} onClick={() => setActiveSection(section.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeSection === section.id ? 'bg-brand-red/20 text-brand-red' : 'text-foreground-muted hover:bg-background-tertiary hover:text-foreground'}`}>
                  <span className="text-xl">{section.icon}</span>
                  <span className="font-medium">{section.title}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3 space-y-6">

          {/* PAYROLL */}
          {activeSection === 'payroll' && (
            <>
              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Overtime &amp; Premium Pay</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">Overtime Rate</label>
                      <span className="text-brand-red font-bold">{settings.overtimeRatePercentage}%</span>
                    </div>
                    <input type="range" min="100" max="200" value={settings.overtimeRatePercentage} onChange={(e) => set('overtimeRatePercentage')(Number(e.target.value))} className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-brand-red" />
                    <p className="text-xs text-foreground-muted mt-1">Employees receive {settings.overtimeRatePercentage}% of regular rate for overtime</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">Night Differential Rate</label>
                      <span className="text-brand-blue font-bold">{settings.nightDifferentialPercentage}%</span>
                    </div>
                    <input type="range" min="100" max="150" value={settings.nightDifferentialPercentage} onChange={(e) => set('nightDifferentialPercentage')(Number(e.target.value))} className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-brand-blue" />
                    <p className="text-xs text-foreground-muted mt-1">Applied for work between 10 PM and 6 AM</p>
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Cash Advance Limits</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Max Cash Advance (Regular)</label>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted">₱</span><input type="number" value={settings.maxCashAdvanceRegular} onChange={(e) => set('maxCashAdvanceRegular')(Number(e.target.value))} className="input pl-10" /></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Max Cash Advance (Contractual)</label>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted">₱</span><input type="number" value={settings.maxCashAdvanceContractual} onChange={(e) => set('maxCashAdvanceContractual')(Number(e.target.value))} className="input pl-10" /></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Max Salary Loan</label>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted">₱</span><input type="number" value={settings.maxSalaryLoan} onChange={(e) => set('maxSalaryLoan')(Number(e.target.value))} className="input pl-10" /></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Loan Interest Rate (%/month)</label>
                    <input type="number" step="0.1" value={settings.salaryLoanInterestRate} onChange={(e) => set('salaryLoanInterestRate')(Number(e.target.value))} className="input" />
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Pay Period</h3>
                <select value={settings.payPeriod} onChange={(e) => set('payPeriod')(e.target.value)} className="input w-full sm:w-auto">
                  <option value="weekly">Weekly</option>
                  <option value="biweekly">Bi-Weekly</option>
                  <option value="semi_monthly">Semi-Monthly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </>
          )}

          {/* SCHEDULE */}
          {activeSection === 'schedule' && (
            <>
              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Work Hours</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Start Time</label>
                    <input type="time" value={settings.workStartTime} onChange={(e) => set('workStartTime')(e.target.value)} className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">End Time</label>
                    <input type="time" value={settings.workEndTime} onChange={(e) => set('workEndTime')(e.target.value)} className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Break Duration (min)</label>
                    <input type="number" min="0" max="120" value={settings.breakDuration} onChange={(e) => set('breakDuration')(Number(e.target.value))} className="input" />
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Late Grace Period</h3>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">Grace Minutes</label>
                  <span className="text-brand-red font-bold">{settings.graceMinutes} min</span>
                </div>
                <input type="range" min="0" max="30" value={settings.graceMinutes} onChange={(e) => set('graceMinutes')(Number(e.target.value))} className="w-full h-2 bg-background-tertiary rounded-lg appearance-none cursor-pointer accent-brand-red" />
                <p className="text-xs text-foreground-muted mt-1">Employees arriving within {settings.graceMinutes} minutes after start time are not marked late</p>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Working Days</h3>
                <div className="flex gap-2 flex-wrap">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
                    const days = JSON.parse(settings.workingDays || '[1,2,3,4,5]') as number[];
                    const active = days.includes(i);
                    return (
                      <button key={d} type="button" onClick={() => {
                        const updated = active ? days.filter((x) => x !== i) : [...days, i].sort();
                        set('workingDays')(JSON.stringify(updated));
                      }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${active ? 'bg-brand-red text-white' : 'bg-background-secondary text-foreground-muted'}`}>
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* POLICIES */}
          {activeSection === 'policies' && (
            <>
              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Leave Policies</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Vacation Leave — Regular (days/year)</label>
                    <input type="number" min="0" value={settings.vacationLeaveDaysRegular} onChange={(e) => set('vacationLeaveDaysRegular')(Number(e.target.value))} className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Sick Leave — Regular (days/year)</label>
                    <input type="number" min="0" value={settings.sickLeaveDaysRegular} onChange={(e) => set('sickLeaveDaysRegular')(Number(e.target.value))} className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Vacation Leave — Contractual (days/year)</label>
                    <input type="number" min="0" value={settings.vacationLeaveDaysContractual} onChange={(e) => set('vacationLeaveDaysContractual')(Number(e.target.value))} className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground-muted mb-2">Sick Leave — Contractual (days/year)</label>
                    <input type="number" min="0" value={settings.sickLeaveDaysContractual} onChange={(e) => set('sickLeaveDaysContractual')(Number(e.target.value))} className="input" />
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Mandatory Deductions</h3>
                <div className="space-y-3">
                  {([['sssEnabled', 'SSS'], ['philhealthEnabled', 'PhilHealth'], ['pagibigEnabled', 'Pag-IBIG'], ['taxEnabled', 'Income Tax (BIR)']] as [keyof Settings, string][]).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-background-secondary">
                      <span className="font-medium text-foreground">{label}</span>
                      <button type="button" onClick={() => set(key)(!settings[key])} className={`relative w-11 h-6 rounded-full transition-colors border-0 p-0 cursor-pointer flex-shrink-0 ${settings[key] ? 'bg-brand-red' : 'bg-background-tertiary'}`}>
                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Request Permissions</h3>
                <div className="space-y-3">
                  {([['allowOvertimeRequests', 'Overtime Requests'], ['allowCashAdvance', 'Cash Advance'], ['allowSalaryLoan', 'Salary Loan'], ['allowBale', 'Bale']] as [keyof Settings, string][]).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-background-secondary">
                      <span className="font-medium text-foreground">{label}</span>
                      <button type="button" onClick={() => set(key)(!settings[key])} className={`relative w-11 h-6 rounded-full transition-colors border-0 p-0 cursor-pointer flex-shrink-0 ${settings[key] ? 'bg-brand-red' : 'bg-background-tertiary'}`}>
                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* SYSTEM */}
          {activeSection === 'system' && (
            <>
              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Attendance Input Methods</h3>
                <div className="space-y-3">
                  {([['biometricEnabled', 'Biometric Attendance'], ['manualEntryEnabled', 'Manual Entry'], ['manualEntryRequiresApproval', 'Manual Entry Requires Approval']] as [keyof Settings, string][]).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-background-secondary">
                      <span className="font-medium text-foreground">{label}</span>
                      <button type="button" onClick={() => set(key)(!settings[key])} className={`relative w-11 h-6 rounded-full transition-colors border-0 p-0 cursor-pointer flex-shrink-0 ${settings[key] ? 'bg-brand-red' : 'bg-background-tertiary'}`}>
                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-foreground mb-4">Danger Zone</h3>
                <p className="text-sm text-foreground-muted mb-4">These settings affect all employees in your company. Changes take effect immediately.</p>
                <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/5">
                  <p className="text-sm text-red-400">To reset all settings to defaults, contact your system administrator.</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
