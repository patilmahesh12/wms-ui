import React from 'react';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils';

interface RoleBadgeProps {
  role: UserRole;
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, className }) => {
  const labels: Record<string, string> = {
    admin: 'Admin',
    auditor: 'Auditor',
    technician: 'Technician',
  };

  return (
    <span
      className={cn(
        'text-[15px] font-medium text-[var(--text-secondary)] capitalize',
        className
      )}
    >
      {labels[role] || role}
    </span>
  );
};
