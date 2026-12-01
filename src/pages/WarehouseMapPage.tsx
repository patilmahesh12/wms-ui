import React, { useState } from 'react';
import { useWarehouseMap } from '@/hooks/useWarehouseMap';
import { useAuth } from '@/context/AuthContext';
import { WarehouseLocation } from '@/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { MapCell } from '@/components/map/MapCell';
import { MapLegend } from '@/components/map/MapLegend';
import { PalletDetailsPanel } from '@/components/map/PalletDetailsPanel';
import { LoadPalletDialog } from '@/components/map/LoadPalletDialog';
import { RotateCw, AlertTriangle } from 'lucide-react';

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];
const ROWS = [1, 2, 3, 4, 5];

export const WarehouseMapPage: React.FC = () => {
  const { user } = useAuth();
  const { data, isLoading, isPolling, pollingError, lastUpdated, refresh } =
    useWarehouseMap(3000);

  const [selectedLocation, setSelectedLocation] =
    useState<WarehouseLocation | null>(null);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [loadInitialDest, setLoadInitialDest] = useState<string | undefined>(undefined);
  const [highlightedCellCode, setHighlightedCellCode] = useState<string | null>(null);

  const canLoad = user?.role === 'technician' || user?.role === 'admin';

  const freeLocations =
    data?.locations.filter((loc) => !loc.is_transfer_point && !loc.occupied) ?? [];

  const currentSelectedState = selectedLocation
    ? data?.locations.find((l) => l.code === selectedLocation.code) ?? null
    : null;

  const handleCellClick = (location: WarehouseLocation) => {
    setSelectedLocation(location);
    if (!location.is_transfer_point && !location.occupied) {
      setLoadInitialDest(location.code);
    }
  };

  const handleClosePanel = () => {
    setSelectedLocation(null);
  };

  const handleOpenLoadDialog = (preselectedDest?: string) => {
    setLoadInitialDest(preselectedDest || (freeLocations[0]?.code ?? ''));
    setIsLoadDialogOpen(true);
  };

  const handleLoadSuccess = (_palletNumber: string, destinationCode: string) => {
    setHighlightedCellCode(destinationCode);
    setTimeout(() => {
      setHighlightedCellCode(null);
    }, 3500);
    refresh();
  };

  const handleUnloadSuccess = (_palletNumber: string, locationCode: string) => {
    setHighlightedCellCode(locationCode);
    setTimeout(() => {
      setHighlightedCellCode(null);
    }, 3500);
    refresh();
  };

  const getLocation = (col: string, row: number): WarehouseLocation | undefined => {
    if (!data?.locations) return undefined;
    return data.locations.find((l) => l.column === col && l.row === row);
  };

  const formatTime = (date: Date | null) => {
    if (!date) return '—';
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Map"
        description="5×5 floor plan with transfer bay A1 and 24 storage locations."
        actions={
          <>
            <span className="font-mono text-[13px] text-[var(--text-muted)] tabular-nums">
              Updated {formatTime(lastUpdated)}
            </span>
            <button
              type="button"
              onClick={() => refresh()}
              disabled={isLoading || isPolling}
              aria-label="Refresh map data"
              className="btn-base btn-secondary btn-sm"
            >
              <RotateCw
                className={`h-4 w-4 ${isPolling ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            {canLoad && (
              <button
                type="button"
                data-testid="load-button"
                onClick={() =>
                  handleOpenLoadDialog(
                    selectedLocation && !selectedLocation.occupied && !selectedLocation.is_transfer_point
                      ? selectedLocation.code
                      : undefined
                  )
                }
                disabled={isLoading || freeLocations.length === 0}
                className="btn-base btn-primary btn-sm"
              >
                Load pallet
              </button>
            )}
          </>
        }
      />

      {pollingError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-3 text-[14px] text-[var(--warning-text)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Sync delayed:</strong> {pollingError}. Reconnecting automatically.
            </span>
          </div>
          <button
            type="button"
            onClick={() => refresh()}
            className="font-medium underline hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Compact Summary Strip */}
      <div className="panel grid grid-cols-3 divide-x divide-[var(--border-subtle)]">
        <div className="p-4 sm:p-5">
          <div
            data-testid="map-count-occupied"
            className="font-mono text-[32px] sm:text-[38px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
          >
            {data?.counts ? data.counts.occupied : '—'}
          </div>
          <div className="mt-1.5 text-[14px] text-[var(--text-muted)]">Occupied</div>
        </div>

        <div className="p-4 sm:p-5">
          <div
            data-testid="map-count-free"
            className="font-mono text-[32px] sm:text-[38px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
          >
            {data?.counts ? data.counts.free : '—'}
          </div>
          <div className="mt-1.5 text-[14px] text-[var(--text-muted)]">Free</div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="font-mono text-[32px] sm:text-[38px] font-semibold leading-none text-[var(--text-primary)] tabular-nums">
            {data?.counts ? data.counts.total_storage : 24}
          </div>
          <div className="mt-1.5 text-[14px] text-[var(--text-muted)]">Total storage</div>
        </div>
      </div>

      {/* Floor Plan Panel */}
      <div className="panel p-3 sm:p-6">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-4">
          <MapLegend />
          <span className="text-[13px] text-[var(--text-muted)]">
            Select a cell to inspect or operate
          </span>
        </div>

        {isLoading ? (
          <div className="flex h-72 items-center justify-center text-[15px] text-[var(--text-muted)]">
            Loading floor plan...
          </div>
        ) : !data?.locations?.length ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-[15px] text-[var(--text-muted)]">
            <p>Unable to display warehouse grid.</p>
            <button
              type="button"
              onClick={() => refresh()}
              className="btn-base btn-secondary btn-sm"
            >
              Retry
            </button>
          </div>
        ) : (
          <div
            data-testid="map-grid"
            className="w-full max-w-[640px]"
          >
            {/* Column Letters */}
            <div className="mb-1.5 grid grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] sm:grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2.5 text-center font-mono text-[14px] font-semibold text-[var(--text-muted)]">
              <div />
              {COLUMNS.map((col) => (
                <div key={col} className="py-1">
                  {col}
                </div>
              ))}
            </div>

            {/* Rows */}
            <div className="space-y-1.5 sm:space-y-2.5">
              {ROWS.map((row) => (
                <div
                  key={row}
                  className="grid grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] sm:grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2.5 items-center"
                >
                  <div className="flex items-center justify-center font-mono text-[14px] font-semibold text-[var(--text-muted)]">
                    {row}
                  </div>

                  {COLUMNS.map((col) => {
                    const location = getLocation(col, row);
                    if (!location) {
                      return (
                        <div
                          key={`${col}${row}`}
                          className="aspect-square rounded-[4px] border border-dashed border-[var(--border)] bg-[var(--bg-subtle)]"
                        />
                      );
                    }
                    return (
                      <MapCell
                        key={location.code}
                        location={location}
                        isSelected={selectedLocation?.code === location.code}
                        isHighlighted={highlightedCellCode === location.code}
                        onClick={handleCellClick}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <PalletDetailsPanel
        selectedLocation={selectedLocation}
        currentLocationState={currentSelectedState}
        onClose={handleClosePanel}
        onRefreshMap={refresh}
        onUnloadSuccess={handleUnloadSuccess}
      />

      <LoadPalletDialog
        isOpen={isLoadDialogOpen}
        freeLocations={freeLocations}
        initialDestination={loadInitialDest}
        onClose={() => setIsLoadDialogOpen(false)}
        onSuccess={handleLoadSuccess}
        onRefreshMap={refresh}
      />
    </div>
  );
};
export default WarehouseMapPage;
