'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

export default function Header({ onMenuClick, title }: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasClockedIn, setHasClockedIn] = useState(false);
  const [hasClockedOut, setHasClockedOut] = useState(false);
  const [isClocking, setIsClocking] = useState(false);
  const { data: session } = useSession();
  const role = session?.user?.role ?? '';
  const isAdmin = ['super_admin', 'admin'].includes(role);

  const currentDate = new Date().toLocaleDateString('en-PH', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  // Fetch today's attendance status on mount
  useEffect(() => {
    fetch('/api/attendance/status')
      .then((r) => r.json())
      .then((d) => {
        setHasClockedIn(d.hasClockedIn ?? false);
        setHasClockedOut(d.hasClockedOut ?? false);
      })
      .catch(() => {});
  }, []);

  const handleClock = async () => {
    if (isClocking || hasClockedOut) return;
    setIsClocking(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputMethod: 'manual' }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.action === 'time_in') {
          setHasClockedIn(true);
          setHasClockedOut(false);
        } else if (data.action === 'time_out') {
          setHasClockedOut(true);
        }
        window.location.href = '/attendance';
      }
    } catch { /* ignore */ }
    finally { setIsClocking(false); }
  };

  // Determine button label + style
  const clockLabel = isClocking
    ? '...'
    : hasClockedOut
    ? 'Done'
    : hasClockedIn
    ? 'Time Out'
    : 'Time In';

  const clockStyle: React.CSSProperties = hasClockedOut
    ? { background: 'rgba(100,100,120,0.15)', color: 'rgba(200,200,225,0.4)', border: '1px solid rgba(255,255,255,0.08)', cursor: 'not-allowed' }
    : hasClockedIn
    ? { background: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }
    : { background: 'rgba(237,27,36,0.1)', color: '#FF3B43', border: '1px solid rgba(237,27,36,0.2)' };

  return (
    <header
      className="sticky top-0 z-30"
      style={{
        background: 'rgba(7,7,15,0.8)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 lg:px-6">
        {/* Left — menu + title */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-xl transition-colors"
            style={{ color: 'rgba(255,255,255,0.5)' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.color = 'rgba(255,255,255,0.9)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 className="text-lg font-bold text-white">{title}</h1>
            <p className="text-xs hidden sm:block" style={{ color: 'rgba(200,200,225,0.35)' }}>{currentDate}</p>
          </div>
        </div>

        {/* Right — actions */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          {isAdmin && (
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 rounded-xl transition-all duration-200"
                style={{ color: 'rgba(255,255,255,0.4)', border: '1px solid transparent' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.4)';
                  e.currentTarget.style.borderColor = 'transparent';
                }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                  <div
                    className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in"
                    style={{ background: '#0e0e1c', border: '1px solid rgba(255,255,255,0.09)' }}
                  >
                    <div className="px-4 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.03)' }}>
                      <h3 className="font-semibold text-white text-sm">Notifications</h3>
                    </div>
                    <div className="p-5 text-center">
                      <svg className="w-10 h-10 mx-auto mb-2.5 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <p className="text-sm" style={{ color: 'rgba(200,200,225,0.4)' }}>Check requests for pending approvals</p>
                    </div>
                    <Link
                      href="/requests"
                      onClick={() => setShowNotifications(false)}
                      className="block p-3 text-center text-sm font-semibold text-brand-red hover:bg-white/[0.04] transition-colors"
                      style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
                    >
                      View all requests →
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Clock In / Out button */}
          <button
            onClick={handleClock}
            disabled={hasClockedOut || isClocking}
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
            style={clockStyle}
            onMouseEnter={(e) => {
              if (!hasClockedOut && !isClocking) {
                e.currentTarget.style.opacity = '0.85';
                e.currentTarget.style.boxShadow = hasClockedIn
                  ? '0 0 20px rgba(245,158,11,0.15)'
                  : '0 0 20px rgba(237,27,36,0.15)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
              e.currentTarget.style.boxShadow = '';
            }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {clockLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
