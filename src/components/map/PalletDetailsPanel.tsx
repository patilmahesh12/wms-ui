import React, { useState, useEffect } from 'react';
import { WarehouseLocation, PalletDetail } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { UnloadConfirmDialog } from '@/components/map/UnloadConfirmDialog';
import { formatHumanDateTime } from '@/lib/utils';
import { X, AlertTriangle } from 'lucide-react';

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

  const wasUnloadedLive =
    isUnloadedLocally ||
    (selectedLocation.occupied && currentLocationState && !currentLocationState.occupied);

  const canUnload =
    (user?.role === 'technician' || user?.role === 'admin') &&
    selectedLocation.occupied &&
    !selectedLocation.is_transfer_point &&
    !wasUnloadedLive;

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
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--bg-surface)]"
        role="dialog"
        aria-labelledby="pallet-details-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-muted)]">
              Location Details
            </div>
            <h3
              id="pallet-details-title"
              className="font-mono text-[19px] font-semibold text-[var(--text-primary)]"
            >
              Location {selectedLocation.code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pallet details panel"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* State A: Transfer Point A1 */}
          {selectedLocation.is_transfer_point && (
            <div className="space-y-4">
              <div className="rounded-[4px] border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                <div className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Primary Transfer Point
                </div>
                <p className="mt-1.5 text-[14px] text-[var(--text-secondary)] leading-relaxed">
                  Transient entry and exit bay. Pallets pass through A1 during load and unload transfers and never remain stored here.
                </p>
              </div>
              <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-[15px]">
                <div className="flex justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Type</dt>
                  <dd className="font-mono font-medium text-[var(--text-primary)]">Transfer bay (I/O)</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Storage capacity</dt>
                  <dd className="font-mono text-[var(--text-primary)]">Excluded</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Status</dt>
                  <dd className="font-medium text-[var(--text-primary)]">Operational</dd>
                </div>
              </dl>
            </div>
          )}

          {/* State B: Free Storage */}
          {(!selectedLocation.is_transfer_point && !selectedLocation.occupied) || isUnloadedLocally ? (
            <div className="space-y-4">
              <div className="rounded-[4px] border border-[var(--map-free-border)] bg-[var(--map-free-bg)] p-4 text-[14px] text-[var(--map-free-text)]">
                <div className="font-semibold text-[16px]">Free storage location</div>
                <p className="mt-1">
                  Location <span className="font-mono font-semibold">{selectedLocation.code}</span> is empty and ready to receive a pallet.
                </p>
              </div>
              <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-[15px]">
                <div className="flex justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Capacity</dt>
                  <dd className="font-mono text-[var(--text-primary)]">1 pallet</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Occupant</dt>
                  <dd className="font-mono text-[var(--text-primary)]">None</dd>
                </div>
              </dl>
            </div>
          ) : null}

          {/* State C: Pallet Unloaded Remotely While Open */}
          {wasUnloadedLive && !isUnloadedLocally && (
            <div className="flex items-start gap-2.5 rounded-[4px] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3.5 text-[14px] text-[var(--warning-text)]">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="block font-semibold text-[15px]">Pallet Removed</strong>
                This pallet was unloaded in another session and is no longer at {selectedLocation.code}.
              </div>
            </div>
          )}

          {/* State D: Loading */}
          {selectedLocation.occupied && !isUnloadedLocally && isLoading && (
            <div className="py-10 text-center text-[15px] text-[var(--text-muted)]">
              Loading pallet details...
            </div>
          )}

          {/* State E: Fetch Error */}
          {selectedLocation.occupied && !isUnloadedLocally && fetchError && (
            <div className="rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-4 text-[14px] text-[var(--danger-text)]">
              <strong>Error loading pallet:</strong> {fetchError}
            </div>
          )}

          {/* State F: Occupied Pallet Definition List */}
          {selectedLocation.occupied && !isUnloadedLocally && !isLoading && (palletDetail || selectedLocation.pallet) && (
            <div className="space-y-4">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-muted)]">
                  Item / Product
                </div>
                <h4 className="mt-1 text-[18px] font-semibold text-[var(--text-primary)]">
                  {palletDetail?.item_name || selectedLocation.pallet?.item_name}
                </h4>
              </div>

              <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-[15px]">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Pallet number</dt>
                  <dd className="font-mono font-semibold text-[var(--text-primary)]">
                    {palletDetail?.pallet_number || selectedLocation.pallet?.pallet_number}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Barcode</dt>
                  <dd className="font-mono text-[var(--text-primary)]">
                    {palletDetail?.barcode || '—'}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Location</dt>
                  <dd className="font-mono font-semibold text-[var(--text-primary)]">
                    {selectedLocation.code}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Quantity</dt>
                  <dd className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {(palletDetail?.quantity ?? selectedLocation.pallet?.quantity ?? 0).toLocaleString()}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Loaded at</dt>
                  <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                    {formatHumanDateTime(palletDetail?.loaded_at)}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-[var(--text-muted)]">Loaded by</dt>
                  <dd className="font-mono text-[var(--text-primary)]">
                    {palletDetail?.loaded_by || 'System / Seeded'}
                  </dd>
                </div>

                {palletDetail?.unloaded_at && (
                  <>
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-[var(--text-muted)]">Unloaded at</dt>
                      <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                        {formatHumanDateTime(palletDetail.unloaded_at)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-[var(--text-muted)]">Unloaded by</dt>
                      <dd className="font-mono text-[var(--text-primary)]">
                        {palletDetail.unloaded_by || '—'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5">
          {canUnload && (
            <button
              type="button"
              data-testid="unload-button"
              onClick={() => setShowUnloadDialog(true)}
              className="btn-base btn-danger w-full"
            >
              Unload pallet
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn-base btn-secondary w-full"
          >
            Close Panel
          </button>
        </div>
      </div>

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
