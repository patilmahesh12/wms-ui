import React from 'react';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils';
import { Shield, Eye, Wrench } from 'lucide-react';

interface RoleBadgeProps {
  role: UserRole;
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, className }) => {
  const getBadgeConfig = () => {
    switch (role) {
      case 'admin':
        return {
          label: 'Admin',
          icon: Shield,
          styles: 'bg-purple-100 text-purple-800 border-purple-200',
        };
      case 'auditor':
        return {
          label: 'Auditor',
          icon: Eye,
          styles: 'bg-amber-100 text-amber-800 border-amber-200',
        };
      case 'technician':
        return {
          label: 'Technician',
          icon: Wrench,
          styles: 'bg-blue-100 text-blue-800 border-blue-200',
        };
      default:
        return {
          label: role,
          icon: Shield,
          styles: 'bg-slate-100 text-slate-800 border-slate-200',
        };
    }
  };

  const config = getBadgeConfig();
  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border shadow-xs',
        config.styles,
        className
      )}
    >
      <IconComponent className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
};
