import React, { useState, useEffect } from 'react';
import { WarehouseLocation, PalletDetail } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { UnloadConfirmDialog } from '@/components/map/UnloadConfirmDialog';
import {
  X,
  Package,
  Barcode,
  Layers,
  MapPin,
  Calendar,
  User,
  ArrowDownUp,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

interface PalletDetailsPanelProps {
  selectedLocation: WarehouseLocation | null;
  currentLocationState?: WarehouseLocation | null;
  onClose: () => void;
  onRefreshMap: () => Promise<void>;
  onUnloadSuccess?: (palletNumber: string, locationCode: string) => void;
}

export const PalletDetailsPanel: React.FC<PalletDetailsPanelProps> = ({
  selectedLocation,
  currentLocationState,
  onClose,
  onRefreshMap,
  onUnloadSuccess,
}) => {
  const { user } = useAuth();
  const [palletDetail, setPalletDetail] = useState<PalletDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showUnloadDialog, setShowUnloadDialog] = useState<boolean>(false);
  const [isUnloadedLocally, setIsUnloadedLocally] = useState<boolean>(false);

  const palletId = selectedLocation?.pallet?.id;

  // Reset local unload state when selected location changes
  useEffect(() => {
    setIsUnloadedLocally(false);
  }, [selectedLocation?.code]);

  useEffect(() => {
    let isMounted = true;

    if (!selectedLocation || !selectedLocation.occupied || !palletId || isUnloadedLocally) {
      setPalletDetail(null);
      setIsLoading(false);
      setFetchError(null);
      return;
    }

    const loadPallet = async () => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const data = await warehouseApi.getPallet(palletId);
        if (isMounted) {
          setPalletDetail(data);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          if (err instanceof ApiError) {
            setFetchError(err.message);
          } else {
            setFetchError('Failed to fetch pallet details.');
          }
          setIsLoading(false);
        }
      }
    };

    loadPallet();

    return () => {
      isMounted = false;
    };
  }, [selectedLocation, palletId, isUnloadedLocally]);

  if (!selectedLocation) {
    return null;
  }

  // Detect if location was unloaded live or locally
  const wasUnloadedLive =
    isUnloadedLocally ||
    (selectedLocation.occupied && currentLocationState && !currentLocationState.occupied);

  // Can the current user unload this location?
  // Technician and Admin only; forbidden for A1 or free cells or already unloaded
  const canUnload =
    (user?.role === 'technician' || user?.role === 'admin') &&
    selectedLocation.occupied &&
    !selectedLocation.is_transfer_point &&
    !wasUnloadedLive;

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'medium',
      });
    } catch {
      return dateStr;
    }
  };

  const handleUnloadSuccessInternal = async (palletNum: string, locCode: string) => {
    setIsUnloadedLocally(true);
    setPalletDetail(null);
    if (onUnloadSuccess) {
      onUnloadSuccess(palletNum, locCode);
    }
    await onRefreshMap();
  };

  return (
    <>
      <div
        data-testid="pallet-details"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-in-out"
        role="dialog"
        aria-labelledby="pallet-details-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Location Inspection
            </span>
            <h3
              id="pallet-details-title"
              className="text-lg font-mono font-bold text-slate-900"
            >
              Location {selectedLocation.code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pallet details panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* State A: Location is Transfer Point A1 */}
          {selectedLocation.is_transfer_point && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-blue-900 font-semibold text-sm">
                <ArrowDownUp className="h-5 w-5 text-blue-600" />
                <span>Primary Transfer Point (I/O Gate)</span>
              </div>
              <p className="text-xs text-blue-800 leading-relaxed">
                A1 is the primary transient gateway for warehouse entry and exit. The automated shuttle transfers pallets between A1 and storage locations.
              </p>
              <div className="rounded-lg bg-white/80 p-3 border border-blue-100 text-xs text-slate-600 space-y-1">
                <div><strong className="text-slate-800">Storage capacity:</strong> Excluded (Transient I/O only)</div>
                <div><strong className="text-slate-800">Status:</strong> Operational</div>
              </div>
            </div>
          )}

          {/* State B: Location is Free Storage */}
          {(!selectedLocation.is_transfer_point && !selectedLocation.occupied) || isUnloadedLocally ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-900 font-semibold text-sm">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>Storage Location Available</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Location <strong>{selectedLocation.code}</strong> is currently free and ready to receive a pallet.
              </p>
              <div className="rounded-lg bg-white/80 p-3 border border-emerald-100 text-xs text-slate-600 space-y-1">
                <div><strong className="text-slate-800">Capacity:</strong> 1 Pallet</div>
                <div><strong className="text-slate-800">Current Occupant:</strong> None</div>
              </div>
            </div>
          ) : null}

          {/* State C: Pallet Was Unloaded while panel was open */}
          {wasUnloadedLive && !isUnloadedLocally && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <strong className="font-semibold block text-sm">Pallet Removed</strong>
                This pallet was unloaded in another operation and is no longer stored at location {selectedLocation.code}.
              </div>
            </div>
          )}

          {/* State D: Location is Occupied (Loading state) */}
          {selectedLocation.occupied && !isUnloadedLocally && isLoading && (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="text-xs">Fetching pallet details...</span>
            </div>
          )}

          {/* State E: Location is Occupied (Fetch Error) */}
          {selectedLocation.occupied && !isUnloadedLocally && fetchError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              <strong>Error loading pallet:</strong> {fetchError}
            </div>
          )}

          {/* State F: Pallet Details Display */}
          {selectedLocation.occupied && !isUnloadedLocally && !isLoading && (palletDetail || selectedLocation.pallet) && (
            <div className="space-y-5">
              {/* Title card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Item Information
                </span>
                <h4 className="mt-1 text-base font-bold text-slate-900">
                  {palletDetail?.item_name || selectedLocation.pallet?.item_name}
                </h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-900">
                    <Package className="h-3.5 w-3.5" />
                    In Stock
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700">
                    <Layers className="h-3.5 w-3.5" />
                    Qty: {palletDetail?.quantity ?? selectedLocation.pallet?.quantity} units
                  </span>
                </div>
              </div>

              {/* Detailed attributes grid */}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-2xs">
                <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm">
                  <span className="flex items-center gap-2 text-slate-500 font-medium">
                    <Package className="h-4 w-4 text-slate-400" />
                    Pallet Number
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {palletDetail?.pallet_number || selectedLocation.pallet?.pallet_number}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm">
                  <span className="flex items-center gap-2 text-slate-500 font-medium">
                    <Barcode className="h-4 w-4 text-slate-400" />
                    Barcode
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {palletDetail?.barcode || '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm">
                  <span className="flex items-center gap-2 text-slate-500 font-medium">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    Location
                  </span>
                  <span className="font-semibold text-blue-600">
                    {selectedLocation.code}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm">
                  <span className="flex items-center gap-2 text-slate-500 font-medium">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    Loaded At
                  </span>
                  <span className="text-right text-slate-800">
                    {formatDate(palletDetail?.loaded_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm">
                  <span className="flex items-center gap-2 text-slate-500 font-medium">
                    <User className="h-4 w-4 text-slate-400" />
                    Loaded By
                  </span>
                  <span className="font-medium text-slate-900">
                    {palletDetail?.loaded_by || 'System / Seeded'}
                  </span>
                </div>

                {palletDetail?.unloaded_at && (
                  <>
                    <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm bg-slate-50/50">
                      <span className="flex items-center gap-2 text-slate-500 font-medium">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        Unloaded At
                      </span>
                      <span className="text-right text-slate-800">
                        {formatDate(palletDetail.unloaded_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3.5 text-xs sm:text-sm bg-slate-50/50">
                      <span className="flex items-center gap-2 text-slate-500 font-medium">
                        <User className="h-4 w-4 text-slate-400" />
                        Unloaded By
                      </span>
                      <span className="font-medium text-slate-900">
                        {palletDetail.unloaded_by || '—'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Unload Action Button (Technician and Admin only) */}
              {canUnload && (
                <div className="pt-2">
                  <button
                    type="button"
                    data-testid="unload-button"
                    onClick={() => setShowUnloadDialog(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-rose-700 focus:outline-hidden focus:ring-2 focus:ring-rose-500 transition-colors"
                  >
                    <ArrowDownUp className="h-4 w-4" />
                    <span>Unload Pallet</span>
                  </button>
                  <p className="mt-1.5 text-center text-[11px] text-slate-400">
                    Dispatches shuttle to return pallet from {selectedLocation.code} to A1.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50/80 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            Close Panel
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Unload */}
      <UnloadConfirmDialog
        isOpen={showUnloadDialog}
        location={selectedLocation}
        palletDetail={palletDetail}
        onClose={() => setShowUnloadDialog(false)}
        onSuccess={handleUnloadSuccessInternal}
        onRefreshMap={onRefreshMap}
      />
    </>
  );
};
