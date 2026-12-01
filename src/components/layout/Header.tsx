import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Menu } from 'lucide-react';

interface HeaderProps {
  onToggleMobileNav: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileNav }) => {
  const { user, logout } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex h-14 w-full items-center justify-between border-b border-[var(--border)] bg-[var(--bg-surface)] px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] lg:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <span className="truncate text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
          Warehouse Management
        </span>
      </div>

      {user && (
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden items-center gap-2 text-[14px] sm:flex">
            <span className="font-mono font-medium text-[var(--text-primary)]">
              {user.username}
            </span>
            <span className="text-[var(--border)]" aria-hidden="true">
              /
            </span>
            <span className="capitalize text-[var(--text-muted)]">{user.role}</span>
          </div>

          <div className="hidden h-5 w-px bg-[var(--border)] sm:block" aria-hidden="true" />

          <button
            type="button"
            data-testid="logout-button"
            onClick={logout}
            className="btn-base btn-secondary btn-sm"
            title="Sign out of current session"
          >
            Sign out
          </button>
        </div>
      )}
    </header>
  );
};
