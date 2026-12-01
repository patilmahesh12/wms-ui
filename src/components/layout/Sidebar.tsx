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
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 bottom-0 flex w-[240px] flex-col border-r border-[var(--border)] bg-[var(--bg-surface)] overflow-y-auto transition-transform duration-150 ease-in-out',
          'top-0 z-50 lg:top-14 lg:z-30 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-4 lg:hidden">
          <span className="text-[14px] font-semibold text-[var(--text-primary)]">
            Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 py-3" aria-label="Main navigation">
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
                    'flex min-h-[44px] items-center gap-3 border-l-2 px-4 py-2 text-[16px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                      : 'border-transparent font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] px-4 py-3 font-mono text-[13px] text-[var(--text-muted)]">
          5×5 Floor · 24 Storage
        </div>
      </aside>
    </>
  );
};
