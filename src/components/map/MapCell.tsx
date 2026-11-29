import React from 'react';
import { WarehouseLocation } from '@/types';
import { ArrowDownUp, PackageCheck, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MapCellProps {
  location: WarehouseLocation;
  isSelected: boolean;
  isHighlighted?: boolean;
  onClick: (location: WarehouseLocation) => void;
}

export const MapCell: React.FC<MapCellProps> = ({ location, isSelected, isHighlighted, onClick }) => {
  const { code, is_transfer_point, occupied, pallet } = location;

  const getCellState = (): 'transfer' | 'occupied' | 'free' => {
    if (is_transfer_point) return 'transfer';
    if (occupied) return 'occupied';
    return 'free';
  };

  const state = getCellState();

  const getStyles = () => {
    if (state === 'transfer') {
      return {
        container:
          'bg-blue-50/90 border-blue-500 text-blue-950 hover:bg-blue-100/90 focus:ring-blue-500',
        badge: 'bg-blue-200/80 text-blue-900 border-blue-300',
        label: 'Transfer',
        icon: ArrowDownUp,
        iconColor: 'text-blue-700',
      };
    }
    if (state === 'occupied') {
      return {
        container:
          'bg-rose-50/90 border-rose-500 text-rose-950 hover:bg-rose-100/90 focus:ring-rose-500',
        badge: 'bg-rose-200/80 text-rose-900 border-rose-300',
        label: 'Occupied',
        icon: PackageCheck,
        iconColor: 'text-rose-700',
      };
    }
    return {
      container:
        'bg-emerald-50/90 border-emerald-500 text-emerald-950 hover:bg-emerald-100/90 focus:ring-emerald-500',
      badge: 'bg-emerald-200/80 text-emerald-900 border-emerald-300',
      label: 'Free',
      icon: CheckCircle2,
      iconColor: 'text-emerald-700',
    };
  };

  const styles = getStyles();
  const IconComponent = styles.icon;

  const accessibleLabel = is_transfer_point
    ? `Location ${code}, Transfer Point A1`
    : occupied && pallet
    ? `Storage Location ${code}, Occupied by Pallet ${pallet.pallet_number}, ${pallet.item_name}`
    : `Storage Location ${code}, Free`;

  return (
    <button
      type="button"
      data-testid={`cell-${code}`}
      data-state={state}
      onClick={() => onClick(location)}
      aria-label={accessibleLabel}
      className={cn(
        'group relative flex aspect-square flex-col justify-between rounded-xl border-2 p-2 sm:p-2.5 text-left transition-all duration-150',
        'focus:outline-hidden focus:ring-2 focus:ring-offset-2',
        styles.container,
        isHighlighted && 'ring-4 ring-amber-400 ring-offset-2 scale-105 z-10 animate-pulse',
        isSelected
          ? 'ring-3 ring-blue-600 ring-offset-2 shadow-md scale-[1.02]'
          : 'shadow-2xs hover:shadow-xs'
      )}
    >
      {/* Top Header: Location Code and Icon */}
      <div className="flex w-full items-center justify-between">
        <span className="font-mono text-sm font-bold sm:text-base tracking-tight">
          {code}
        </span>
        <IconComponent
          className={cn('h-4 w-4 sm:h-5 sm:w-5 shrink-0', styles.iconColor)}
          aria-hidden="true"
        />
      </div>

      {/* Middle Content (Pallet Info if occupied) */}
      <div className="my-auto w-full overflow-hidden">
        {state === 'transfer' ? (
          <div className="text-[11px] font-medium text-blue-800 leading-tight">
            I/O Point
          </div>
        ) : state === 'occupied' && pallet ? (
          <div className="space-y-0.5">
            <div className="truncate font-mono text-[11px] font-bold text-rose-950 sm:text-xs">
              {pallet.pallet_number}
            </div>
            <div className="hidden truncate text-[10px] text-rose-900 sm:block">
              {pallet.item_name}
            </div>
          </div>
        ) : (
          <div className="text-[11px] font-medium text-emerald-800">
            Available
          </div>
        )}
      </div>

      {/* Bottom Status Text Badge */}
      <div className="flex w-full items-center justify-between">
        <span
          className={cn(
            'inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border shadow-2xs',
            styles.badge
          )}
        >
          {styles.label}
        </span>
        {state === 'occupied' && pallet && (
          <span className="hidden text-[10px] font-medium text-rose-800 sm:inline">
            qty: {pallet.quantity}
          </span>
        )}
      </div>
    </button>
  );
};
