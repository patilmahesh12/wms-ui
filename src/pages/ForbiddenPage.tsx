import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ForbiddenPageProps {
  requiredRole?: string;
}

export const ForbiddenPage: React.FC<ForbiddenPageProps> = ({ requiredRole }) => {
  const { user } = useAuth();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Access Restricted
      </h2>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        You are signed in as <strong className="font-semibold text-slate-900">{user?.username}</strong> with the{' '}
        <span className="font-semibold capitalize text-blue-600">{user?.role}</span> role.
        {requiredRole
          ? ` This section requires ${requiredRole} privileges.`
          : ' You do not have permission to view this page.'}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/map"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Warehouse Map</span>
        </Link>
      </div>
    </div>
  );
};
