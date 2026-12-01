import React from 'react';
import { WarehouseLocation } from '@/types';
import { cn } from '@/lib/utils';

interface MapCellProps {
  location: WarehouseLocation;
  isSelected: boolean;
  isHighlighted?: boolean;
  onClick: (location: WarehouseLocation) => void;
}

export const MapCell: React.FC<MapCellProps> = ({
  location,
  isSelected,
  isHighlighted,
  onClick,
}) => {
  const { code, is_transfer_point, occupied, pallet } = location;

  const state: 'transfer' | 'occupied' | 'free' = is_transfer_point
    ? 'transfer'
    : occupied
    ? 'occupied'
    : 'free';

  const accessibleLabel = is_transfer_point
    ? `Location ${code}, Transfer Point A1`
    : occupied && pallet
    ? `Storage Location ${code}, Occupied by Pallet ${pallet.pallet_number}, ${pallet.item_name}`
    : `Storage Location ${code}, Free`;

  const stateStyles =
    state === 'transfer'
      ? 'transfer-hatch border-2 border-[var(--map-transfer-border)] text-[var(--map-transfer-text)] hover:brightness-95'
      : state === 'occupied'
      ? 'border border-[var(--map-occupied-border)] bg-[var(--map-occupied-bg)] text-[var(--map-occupied-text)] hover:bg-[#f5e3e3]'
      : 'border border-[var(--map-free-border)] bg-[var(--map-free-bg)] text-[var(--map-free-text)] hover:bg-[#e3f0e6]';

  return (
    <button
      type="button"
      data-testid={`cell-${code}`}
      data-state={state}
      onClick={() => onClick(location)}
      aria-label={accessibleLabel}
      aria-pressed={isSelected}
      className={cn(
        'relative flex aspect-square w-full min-w-0 lg:min-h-[96px] flex-col justify-between rounded-[4px] p-1.5 sm:p-2.5 text-left transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2',
        stateStyles,
        isSelected && 'ring-2 ring-[var(--accent)] ring-offset-1',
        isHighlighted && !isSelected && 'ring-2 ring-[#b7791f] ring-offset-1'
      )}
    >
      {/* Top row: cell code (13px) + occupied label */}
      <div className="flex w-full items-baseline justify-between gap-1">
        <span className="font-mono text-[13px] font-semibold leading-none tabular-nums">
          {code}
        </span>
        {state === 'occupied' && (
          <span className="hidden text-[13px] font-medium sm:inline">
            Occupied
          </span>
        )}
      </div>

      {/* Bottom content */}
      {state === 'transfer' ? (
        <div className="mt-auto w-full min-w-0">
          <span className="block truncate text-[13px] font-semibold">
            Transfer
          </span>
          <span className="hidden text-[13px] text-[var(--text-secondary)] sm:block">
            Bay A1
          </span>
        </div>
      ) : state === 'occupied' && pallet ? (
        <div className="mt-auto w-full min-w-0 space-y-0.5">
          <div
            title={pallet.pallet_number}
            className="truncate font-mono text-[13px] sm:text-[14px] font-semibold leading-tight"
          >
            {pallet.pallet_number}
          </div>
          <div className="flex items-center justify-between text-[13px] tabular-nums">
            <span className="font-mono text-[var(--map-occupied-text)]">
              <span className="hidden sm:inline">Qty </span>
              {pallet.quantity}
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-auto">
          <span className="text-[13px] font-medium">Free</span>
        </div>
      )}
    </button>
  );
};
