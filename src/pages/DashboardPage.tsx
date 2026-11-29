import React from 'react';
import { BarChart3, TrendingUp, Calendar, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Auditor Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Capacity analytics and 7-day historical warehouse audit trails.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BarChart3 className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Phase 5 Feature: Full Auditor Analytics
          </h2>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            You are logged in as{' '}
            <strong className="text-slate-900">{user?.username}</strong> with role{' '}
            <span className="inline-block rounded-md bg-indigo-100 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-800">
              {user?.role}
            </span>
            . Role-based route guard authorization was verified successfully.
          </p>

          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4 text-left text-xs text-slate-600 space-y-2">
            <div className="font-semibold text-slate-800">Upcoming Phase 5 Capabilities:</div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
              <span>7-day historical occupancy and free capacity Recharts visualization.</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-500 shrink-0" />
              <span>Live current occupancy percentages and total unit metrics.</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
              <span>10 most recent stock event audit logs with timestamp tracking.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;
