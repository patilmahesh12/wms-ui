import React from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
}) => {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
          {title}
        </h1>
        <p className="mt-1 text-[16px] text-[var(--text-muted)]">{description}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
};
