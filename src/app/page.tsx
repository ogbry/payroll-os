'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole, ROLE_DISPLAY_NAMES } from '@/types';

const DEMO_ACCOUNTS: { role: UserRole; title: string; description: string }[] = [
  { role: 'super_admin', title: 'Super Admin', description: 'Full system access (Developers)' },
  { role: 'admin', title: 'Admin', description: 'Manager/Owner access' },
  { role: 'supervisor', title: 'Supervisor', description: 'Team oversight' },
  { role: 'employee_regular', title: 'Regular Employee', description: 'Self-service access' },
  { role: 'employee_contractual', title: 'Contractual', description: 'Limited access' },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!selectedRole) return;

    setIsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));

    login(selectedRole);
    router.push('/dashboard');
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-tgp-red/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-tgp-blue/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-tgp-red/10 rounded-full blur-3xl" />
      </div>

      {/* Login card */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-tgp-red to-tgp-red-dark mb-4 animate-pulse-glow">
            <span className="text-3xl font-bold text-white">TGP</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Payroll Management System
          </h1>
          <p className="text-foreground-muted">
            The Generics Pharmacy • Employee Portal
          </p>
        </div>

        {/* Login form card */}
        <div className="card glass animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-lg font-semibold mb-4 text-foreground">
            Select Demo Account
          </h2>

          <div className="space-y-2 mb-6">
            {DEMO_ACCOUNTS.map((account, index) => (
              <button
                key={account.role}
                onClick={() => setSelectedRole(account.role)}
                className={`w-full p-4 rounded-lg border transition-all duration-200 text-left ${selectedRole === account.role
                    ? 'border-tgp-red bg-tgp-red/10 shadow-lg shadow-tgp-red/20'
                    : 'border-border bg-background-secondary hover:border-tgp-red/50 hover:bg-background-tertiary'
                  }`}
                style={{ animationDelay: `${0.2 + index * 0.05}s` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">{account.title}</p>
                    <p className="text-sm text-foreground-muted">{account.description}</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedRole === account.role
                      ? 'border-tgp-red bg-tgp-red'
                      : 'border-foreground-muted'
                    }`}>
                    {selectedRole === account.role && (
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={handleLogin}
            disabled={!selectedRole || isLoading}
            className={`btn-primary w-full flex items-center justify-center gap-2 ${(!selectedRole || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
              }`}
          >
            {isLoading ? (
              <>
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Signing in...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Sign In
              </>
            )}
          </button>

          <p className="text-center text-sm text-foreground-muted mt-4">
            This is a demo prototype. Select any role to continue.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-foreground-muted mt-6 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          © 2026 The Generics Pharmacy. All rights reserved.
        </p>
      </div>
    </main>
  );
}
