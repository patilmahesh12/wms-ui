import React from 'react';
import { Users, UserPlus, KeyRound, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const UsersPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          User Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Administer warehouse staff, assign system roles, and manage credentials.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Users className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Phase 5 Feature: Full User Administration
          </h2>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            You are logged in as{' '}
            <strong className="text-slate-900">{user?.username}</strong> with role{' '}
            <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800">
              {user?.role}
            </span>
            . Admin authorization was verified successfully.
          </p>

          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4 text-left text-xs text-slate-600 space-y-2">
            <div className="font-semibold text-slate-800">Upcoming Phase 5 Capabilities:</div>
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Create new accounts with Auditor or Technician roles.</span>
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Password reset with automatic token revocation on change.</span>
            </div>
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Role assignment and account deactivation with self-protection safeguards.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default UsersPage;
