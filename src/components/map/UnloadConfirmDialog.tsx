import React, { useState, useEffect } from 'react';
import { WarehouseLocation, PalletDetail } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import { Loader2, X } from 'lucide-react';

interface UnloadConfirmDialogProps {
  isOpen: boolean;
  location: WarehouseLocation | null;
  palletDetail: PalletDetail | null;
  onClose: () => void;
  onSuccess: (unloadedPalletNumber: string, locationCode: string) => void;
  onRefreshMap: () => Promise<void>;
}

export const UnloadConfirmDialog: React.FC<UnloadConfirmDialogProps> = ({
  isOpen,
  location,
  palletDetail,
  onClose,
  onSuccess,
  onRefreshMap,
}) => {
  const { showSuccess, showError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !location) return null;

  const palletNumber = palletDetail?.pallet_number || location.pallet?.pallet_number || 'Unknown';
  const itemName = palletDetail?.item_name || location.pallet?.item_name || 'Item';
  const locationCode = location.code;

  const handleConfirmUnload = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      await warehouseApi.unloadLocation(locationCode);
      showSuccess(`Pallet ${palletNumber} unloaded from ${locationCode} to transfer point A1`);
      onSuccess(palletNumber, locationCode);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code === 'location_empty') {
          showError(`Location ${locationCode} is already empty.`);
          await onRefreshMap();
        } else {
          showError(err.message);
        }
      } else {
        const fallbackMsg = 'Network error while unloading pallet. Check your connection and retry.';
        setError(fallbackMsg);
        showError(fallbackMsg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unload-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="panel w-full max-w-md overflow-hidden">
        <div className="flex items-start justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
          <div>
            <h3 id="unload-dialog-title" className="text-[18px] font-semibold text-[var(--text-primary)]">
              Confirm pallet unload
            </h3>
            <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
              Return pallet to transfer point A1 and clear storage cell.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-[15px]">
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--text-muted)]">Pallet number</dt>
              <dd className="font-mono font-semibold text-[var(--text-primary)]">{palletNumber}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--text-muted)]">Item</dt>
              <dd className="font-medium text-[var(--text-primary)]">{itemName}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--text-muted)]">Location</dt>
              <dd className="font-mono font-semibold text-[var(--text-primary)]">{locationCode}</dd>
            </div>
          </dl>

          <p className="text-[15px] text-[var(--text-secondary)]">
            This moves the pallet to A1 and removes it from active warehouse stock.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3.5 text-[15px] text-[var(--danger-text)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              data-testid="unload-cancel"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-base btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="unload-confirm"
              onClick={handleConfirmUnload}
              disabled={isSubmitting}
              className="btn-base btn-danger"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Unloading...</span>
                </>
              ) : (
                <span>Unload pallet</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
