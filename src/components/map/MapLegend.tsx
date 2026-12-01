import React from 'react';

export const MapLegend: React.FC = () => {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-[var(--text-secondary)]">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-3.5 w-3.5 rounded-[2px] border border-[var(--map-free-border)] bg-[var(--map-free-bg)]"
          aria-hidden="true"
        />
        <span>Free storage</span>
      </div>

      <div className="flex items-center gap-2">
        <span
          className="inline-block h-3.5 w-3.5 rounded-[2px] border border-[var(--map-occupied-border)] bg-[var(--map-occupied-bg)]"
          aria-hidden="true"
        />
        <span>Occupied storage</span>
      </div>

      <div className="flex items-center gap-2">
        <span
          className="transfer-hatch inline-block h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--map-transfer-border)]"
          aria-hidden="true"
        />
        <span>Transfer point (A1)</span>
      </div>
    </div>
  );
};
