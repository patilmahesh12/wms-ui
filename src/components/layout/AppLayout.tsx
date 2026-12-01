import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';

export const AppLayout: React.FC = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="h-full w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)} />
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="h-full pt-14 lg:pl-[240px]">
        <main className="h-full overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6">
          <div className="w-full max-w-[1200px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
