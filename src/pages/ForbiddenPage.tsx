import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

interface ForbiddenPageProps {
  requiredRole?: string;
}

export const ForbiddenPage: React.FC<ForbiddenPageProps> = ({ requiredRole }) => {
  const { user } = useAuth();

  return (
    <div className="py-10">
      <div className="panel max-w-lg p-6">
        <h2 className="text-[20px] font-semibold text-[var(--text-primary)]">
          Access Restricted
        </h2>
        <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
          Signed in as <span className="font-mono font-medium text-[var(--text-primary)]">{user?.username}</span> ({user?.role}).
          {requiredRole
            ? ` This view requires ${requiredRole} access.`
            : ' Your role does not have permission to view this page.'}
        </p>

        <div className="mt-5">
          <Link to="/map" className="btn-base btn-primary">
            Return to warehouse map
          </Link>
        </div>
      </div>
    </div>
  );
};
