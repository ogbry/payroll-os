'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';

const LS_KEY = 'pms_timeclock_in';

function pad(n: number) { return String(n).padStart(2, '0'); }
function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export default function TimeClockWidget() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [timeIn, setTimeIn] = useState<Date | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [clockingOut, setClockingOut] = useState(false);

  const hydrate = useCallback(async () => {
    if (!session?.user?.id) return;
    try {
      const res = await fetch('/api/attendance');
      const data = await res.json();
      const rec = (data.records ?? []).find((r: any) => r.userId === session.user.id);
      if (rec?.timeIn && !rec?.timeOut) {
        const t = new Date(rec.timeIn);
        setTimeIn(t);
        localStorage.setItem(LS_KEY, t.toISOString());
      } else {
        setTimeIn(null);
        localStorage.removeItem(LS_KEY);
      }
    } catch { /* silent */ }
  }, [session?.user?.id]);

  // On mount: instant paint from localStorage, then verify with API
  useEffect(() => {
    if (!session) return;
    const cached = localStorage.getItem(LS_KEY);
    if (cached) setTimeIn(new Date(cached));
    hydrate();
  }, [session, hydrate]);

  // Listen for events dispatched by attendance page and dashboard
  useEffect(() => {
    const onIn = (e: Event) => {
      const t = new Date((e as CustomEvent).detail.timeIn);
      setTimeIn(t);
      localStorage.setItem(LS_KEY, t.toISOString());
      setCollapsed(false);
    };
    const onOut = () => {
      setTimeIn(null);
      localStorage.removeItem(LS_KEY);
    };
    const onRefresh = () => hydrate();

    window.addEventListener('timeclock:in', onIn);
    window.addEventListener('timeclock:out', onOut);
    window.addEventListener('timeclock:refresh', onRefresh);
    return () => {
      window.removeEventListener('timeclock:in', onIn);
      window.removeEventListener('timeclock:out', onOut);
      window.removeEventListener('timeclock:refresh', onRefresh);
    };
  }, [hydrate]);

  // Tick every second while clocked in
  useEffect(() => {
    if (!timeIn) { setElapsed(0); return; }
    const tick = () => setElapsed(Date.now() - timeIn.getTime());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeIn]);

  const handleClockOut = async () => {
    setClockingOut(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputMethod: 'manual' }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to clock out.', 'error'); return; }
      setTimeIn(null);
      localStorage.removeItem(LS_KEY);
      window.dispatchEvent(new CustomEvent('timeclock:out'));
      window.dispatchEvent(new CustomEvent('timeclock:refresh'));
      toast('Clocked out. See you tomorrow!', 'success');
    } catch {
      toast('Network error. Please try again.', 'error');
    } finally {
      setClockingOut(false);
    }
  };

  if (!timeIn) return null;

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-background-card border border-emerald-500/40 shadow-xl hover:border-emerald-500 transition-all"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
        <span className="font-mono text-sm font-bold text-foreground">{formatMs(elapsed)}</span>
        <svg className="w-3.5 h-3.5 text-foreground-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-52 no-print">
      <div className="card border border-emerald-500/30 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-semibold text-foreground">Clocked In</span>
          </div>
          <button
            onClick={() => setCollapsed(true)}
            className="text-foreground-muted hover:text-foreground transition-colors"
            title="Minimize"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
        <p className="text-3xl font-mono font-bold text-center tracking-widest text-foreground mb-4">
          {formatMs(elapsed)}
        </p>
        <button
          onClick={handleClockOut}
          disabled={clockingOut}
          className="w-full py-2 rounded-lg text-sm font-medium bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30 transition-colors disabled:opacity-50"
        >
          {clockingOut ? 'Clocking out...' : 'Clock Out'}
        </button>
      </div>
    </div>
  );
}
