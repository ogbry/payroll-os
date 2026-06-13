'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/lib/toast';
import { ROLE_DISPLAY_NAMES, ROLE_COLORS } from '@/types';
import type { UserRole } from '@/types';

interface Profile {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: string;
  position?: string;
  role: string;
  employmentType: string;
  dateHired?: string;
  basicSalary?: number;
  dailyRate?: number;
  status: string;
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const { toast } = useToast();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', department: '', position: '' });

  // Change password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => r.json())
      .then((data) => {
        setProfile(data);
        setEditForm({
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          department: data.department ?? '',
          position: data.position ?? '',
        });
      })
      .catch(() => toast('Failed to load profile.', 'error'))
      .finally(() => setIsLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to update profile.', 'error'); return; }
      setProfile((prev) => prev ? { ...prev, ...data } : prev);
      setIsEditing(false);
      toast('Profile updated successfully.', 'success');
    } catch { toast('Network error.', 'error'); }
    finally { setIsSaving(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPw(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pwForm),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? 'Failed to change password.', 'error'); return; }
      toast('Password changed successfully.', 'success');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch { toast('Network error.', 'error'); }
    finally { setIsChangingPw(false); }
  };

  const role = (profile?.role ?? '') as UserRole;
  const initials = profile ? `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}` : '?';

  const EyeIcon = ({ open }: { open: boolean }) => open ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-red border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-foreground">My Profile</h2>
        <p className="text-foreground-muted">View and update your account information</p>
      </div>

      {/* ── Profile Info Card ── */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-red to-brand-blue flex items-center justify-center flex-shrink-0">
              <span className="text-white text-2xl font-bold">{initials}</span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">
                {profile ? `${profile.firstName} ${profile.lastName}` : '—'}
              </h3>
              <p className="text-foreground-muted text-sm">{profile?.position || '—'}</p>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className={`badge text-xs ${ROLE_COLORS[role] ?? ''}`}>
                  {ROLE_DISPLAY_NAMES[role] ?? role}
                </span>
                <span className={`badge text-xs ${profile?.status === 'active' ? 'badge-success' : profile?.status === 'on_leave' ? 'badge-info' : 'badge-error'}`}>
                  {profile?.status === 'on_leave' ? 'On Leave' : profile?.status ?? '—'}
                </span>
              </div>
            </div>
          </div>
          {!isEditing && (
            <button onClick={() => setIsEditing(true)} className="btn-secondary text-sm py-2 px-4">
              Edit
            </button>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">First Name</label>
                <input type="text" className="input" value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Last Name</label>
                <input type="text" className="input" value={editForm.lastName}
                  onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Department</label>
                <input type="text" className="input" value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-muted mb-2">Position</label>
                <input type="text" className="input" value={editForm.position}
                  onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setIsEditing(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSaveProfile} disabled={isSaving}
                className={`btn-primary flex-1 ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {([
              ['Employee ID', profile?.employeeId],
              ['Email', profile?.email],
              ['Department', profile?.department || '—'],
              ['Position', profile?.position || '—'],
              ['Employment Type', profile?.employmentType
                ? profile.employmentType.charAt(0).toUpperCase() + profile.employmentType.slice(1)
                : '—'],
              ['Date Hired', profile?.dateHired
                ? new Date(profile.dateHired).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })
                : '—'],
            ] as [string, string | undefined][]).map(([label, value]) => (
              <div key={label} className="p-3 rounded-lg bg-background-secondary">
                <p className="text-xs text-foreground-muted mb-1">{label}</p>
                <p className="text-sm font-medium text-foreground">{value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Compensation Info (view only) ── */}
      {(profile?.basicSalary ?? 0) > 0 && (
        <div className="card">
          <h3 className="text-base font-semibold text-foreground mb-4">Compensation</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-background-secondary">
              <p className="text-xs text-foreground-muted mb-1">Basic Salary</p>
              <p className="text-sm font-bold text-emerald-500">
                ₱{(profile?.basicSalary ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-background-secondary">
              <p className="text-xs text-foreground-muted mb-1">Daily Rate</p>
              <p className="text-sm font-bold text-foreground">
                ₱{(profile?.dailyRate ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-background-secondary">
              <p className="text-xs text-foreground-muted mb-1">Employee Since</p>
              <p className="text-sm font-bold text-foreground">
                {session?.user?.companyName ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Change Password ── */}
      <div className="card">
        <h3 className="text-base font-semibold text-foreground mb-4">Change Password</h3>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-2">Current Password</label>
            <div className="relative">
              <input
                type={showCurrentPw ? 'text' : 'password'}
                className="input pr-10"
                placeholder="Enter your current password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
              <button type="button" onClick={() => setShowCurrentPw(!showCurrentPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground transition-colors">
                <EyeIcon open={showCurrentPw} />
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground-muted mb-2">New Password</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Min. 6 characters"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  required
                  minLength={6}
                />
                <button type="button" onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground transition-colors">
                  <EyeIcon open={showNewPw} />
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground-muted mb-2">Confirm New Password</label>
              <input
                type="password"
                className="input"
                placeholder="Repeat new password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>
          {pwForm.newPassword && pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword && (
            <p className="text-xs text-red-400">Passwords do not match.</p>
          )}
          <button
            type="submit"
            disabled={isChangingPw || (!!pwForm.newPassword && !!pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword)}
            className={`btn-primary ${isChangingPw ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {isChangingPw ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
