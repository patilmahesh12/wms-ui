import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LayoutGrid, Truck, BarChart3, Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { canAccessDashboard, canAccessUsers } = useAuth();

  const navItems = [
    {
      to: '/map',
      label: 'Warehouse Map',
      icon: LayoutGrid,
      testId: 'nav-map',
      visible: true,
    },
    {
      to: '/shuttle',
      label: 'Shuttle Status',
      icon: Truck,
      testId: 'nav-shuttle',
      visible: true,
    },
    {
      to: '/dashboard',
      label: 'Auditor Dashboard',
      icon: BarChart3,
      testId: 'nav-dashboard',
      visible: canAccessDashboard,
    },
    {
      to: '/users',
      label: 'User Admin',
      icon: Users,
      testId: 'nav-users',
      visible: canAccessUsers,
    },
  ];

  const filteredItems = navItems.filter((item) => item.visible);

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out md:static md:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        )}
      >
        {/* Mobile Header inside drawer */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 md:hidden">
          <span className="text-sm font-bold tracking-tight text-slate-800">Navigation</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1.5 p-4">
          <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Operations
          </div>
          {filteredItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                data-testid={item.testId}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="border-t border-slate-200 p-4 text-xs text-slate-400">
          WMS System v1.0.0
        </div>
      </aside>
    </>
  );
};
