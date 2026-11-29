import React, { useState } from 'react';
import { useWarehouseMap } from '@/hooks/useWarehouseMap';
import { useAuth } from '@/context/AuthContext';
import { WarehouseLocation } from '@/types';
import { MapCell } from '@/components/map/MapCell';
import { MapLegend } from '@/components/map/MapLegend';
import { PalletDetailsPanel } from '@/components/map/PalletDetailsPanel';
import { LoadPalletDialog } from '@/components/map/LoadPalletDialog';
import {
  RotateCw,
  AlertTriangle,
  PackageCheck,
  CheckCircle2,
  Boxes,
  ArrowDownUp,
  Loader2,
  PlusCircle,
} from 'lucide-react';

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

  // Can the current user load pallets? (Technician and Admin only; hidden for auditors)
  const canLoad = user?.role === 'technician' || user?.role === 'admin';

  // Free storage locations (excluding A1)
  const freeLocations =
    data?.locations.filter((loc) => !loc.is_transfer_point && !loc.occupied) ?? [];

  // Sync selected location with latest polled data
  const currentSelectedState = selectedLocation
    ? data?.locations.find((l) => l.code === selectedLocation.code) ?? null
    : null;

  const handleCellClick = (location: WarehouseLocation) => {
    setSelectedLocation(location);
    // If user clicked a free storage cell, preselect it for load dialog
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
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Warehouse Map
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live 5×5 floor plan with real-time occupancy updates (polling every 3s).
          </p>
        </div>

        {/* Action Controls & Polling Status */}
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {/* Load Pallet Button (Technician and Admin only) */}
          {canLoad && (
            <button
              type="button"
              data-testid="load-button"
              onClick={() => handleOpenLoadDialog(selectedLocation && !selectedLocation.occupied && !selectedLocation.is_transfer_point ? selectedLocation.code : undefined)}
              disabled={isLoading || freeLocations.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Load Pallet</span>
            </button>
          )}

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  pollingError
                    ? 'bg-amber-400'
                    : isPolling
                    ? 'animate-ping bg-blue-400'
                    : 'bg-emerald-400'
                }`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  pollingError
                    ? 'bg-amber-500'
                    : isPolling
                    ? 'bg-blue-600'
                    : 'bg-emerald-500'
                }`}
              />
            </span>
            <span className="font-medium text-slate-700">
              {isPolling ? 'Updating...' : 'Live'}
            </span>
            <span className="text-slate-400">|</span>
            <span className="font-mono text-slate-500">
              {formatTime(lastUpdated)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => refresh()}
            disabled={isLoading || isPolling}
            aria-label="Refresh map data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${isPolling ? 'animate-spin text-blue-600' : ''}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Error alert if polling has issues */}
      {pollingError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 shadow-2xs"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <div className="flex-1">
            <span className="font-semibold">Live connection warning:</span>{' '}
            {pollingError}. Automatic reconnect is retrying...
          </div>
          <button
            type="button"
            onClick={() => refresh()}
            className="text-xs font-semibold text-amber-900 underline hover:no-underline"
          >
            Retry now
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* Occupied Count */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Occupied
            </span>
            <PackageCheck className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              data-testid="map-count-occupied"
              className="font-mono text-2xl font-bold tracking-tight text-rose-950 sm:text-3xl"
            >
              {data?.counts ? data.counts.occupied : '—'}
            </span>
            <span className="text-xs text-rose-600">cells</span>
          </div>
          <p className="mt-1 text-xs text-rose-700/80">Storage cells in use</p>
        </div>

        {/* Free Count */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Free Capacity
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              data-testid="map-count-free"
              className="font-mono text-2xl font-bold tracking-tight text-emerald-950 sm:text-3xl"
            >
              {data?.counts ? data.counts.free : '—'}
            </span>
            <span className="text-xs text-emerald-600">cells</span>
          </div>
          <p className="mt-1 text-xs text-emerald-700/80">Available for loading</p>
        </div>

        {/* Total Storage */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Storage
            </span>
            <Boxes className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {data?.counts ? data.counts.total_storage : 24}
            </span>
            <span className="text-xs text-slate-500">cells</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Excludes transfer point A1</p>
        </div>

        {/* Transfer Point A1 */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Transfer Point
            </span>
            <ArrowDownUp className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl">
              A1
            </span>
            <span className="text-xs text-blue-600">I/O Bay</span>
          </div>
          <p className="mt-1 text-xs text-blue-700/80">Load / Unload entry point</p>
        </div>
      </div>

      {/* Main Floor Plan Grid Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
              Floor Plan Grid
            </h2>
            <p className="text-xs text-slate-500">
              Select any cell to inspect pallet specifications, load new pallets, or trigger unloads.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-80 flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading warehouse grid...
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            {/* The 5x5 Map Grid */}
            <div
              data-testid="map-grid"
              className="inline-block min-w-[320px] w-full max-w-2xl mx-auto"
            >
              {/* Column Headers (A - E) */}
              <div className="grid grid-cols-[2rem_repeat(5,1fr)] sm:grid-cols-[2.5rem_repeat(5,1fr)] gap-2 mb-2 items-center text-center font-mono text-xs font-bold text-slate-500 sm:text-sm">
                <div /> {/* Empty top-left cell */}
                {COLUMNS.map((col) => (
                  <div key={col} className="py-1">
                    {col}
                  </div>
                ))}
              </div>

              {/* Rows (1 - 5) */}
              <div className="space-y-2">
                {ROWS.map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[2rem_repeat(5,1fr)] sm:grid-cols-[2.5rem_repeat(5,1fr)] gap-2 items-center"
                  >
                    {/* Row Header */}
                    <div className="flex items-center justify-center font-mono text-xs font-bold text-slate-500 sm:text-sm">
                      {row}
                    </div>

                    {/* 5 Column Cells for this Row */}
                    {COLUMNS.map((col) => {
                      const location = getLocation(col, row);
                      if (!location) {
                        return (
                          <div
                            key={`${col}${row}`}
                            className="aspect-square rounded-xl border border-dashed border-slate-200 bg-slate-50"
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
          </div>
        )}

        {/* Legend */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <MapLegend />
        </div>
      </div>

      {/* Pallet Details Drawer / Panel */}
      <PalletDetailsPanel
        selectedLocation={selectedLocation}
        currentLocationState={currentSelectedState}
        onClose={handleClosePanel}
        onRefreshMap={refresh}
        onUnloadSuccess={handleUnloadSuccess}
      />

      {/* Load Pallet Dialog */}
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
