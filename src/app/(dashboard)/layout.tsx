'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import TimeClockWidget from '@/components/TimeClockWidget';

const TITLE_MAP: Record<string, string> = {
  '/dashboard':  'Dashboard',
  '/attendance': 'Attendance',
  '/requests':   'Requests',
  '/leave':      'Leave',
  '/payroll':    'Payroll',
  '/payslip':    'My Payslip',
  '/profile':    'My Profile',
  '/employees':  'Employees',
  '/settings':   'Settings',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = ['super_admin', 'admin'].includes(session?.user?.role ?? '');
  const rawTitle = TITLE_MAP[pathname] ?? 'PayrollOS';
  const title = pathname === '/payslip' && isAdmin ? 'Payslips' : rawTitle;

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#07070f' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-brand-red-dark flex items-center justify-center glow-red">
            <span className="text-white font-black text-sm">P</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[0,1,2].map((i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-red animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: '#07070f' }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 p-4 lg:p-6 overflow-auto dash-grid">
          {children}
        </main>
      </div>
      <TimeClockWidget />
    </div>
  );
}
