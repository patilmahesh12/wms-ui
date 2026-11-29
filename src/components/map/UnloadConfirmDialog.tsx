import React, { useState, useEffect } from 'react';
import { WarehouseLocation, PalletDetail } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import { AlertTriangle, ArrowDownUp, Loader2, X } from 'lucide-react';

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
          showError(`Location ${locationCode} is already empty or was unloaded by another user.`);
          await onRefreshMap();
        } else {
          showError(err.message);
        }
      } else {
        const fallbackMsg = 'Failed to unload pallet. Please check network connection.';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <ArrowDownUp className="h-5 w-5" />
            </div>
            <div>
              <h3 id="unload-dialog-title" className="text-base font-bold text-slate-900">
                Confirm Pallet Unload
              </h3>
              <p className="text-xs text-slate-500">
                Retrieve pallet via automated shuttle to Transfer Point A1.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to unload the following pallet from storage location{' '}
            <strong className="font-mono text-slate-900 font-bold">{locationCode}</strong>?
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Pallet Number:</span>
              <span className="font-mono font-bold text-slate-900">{palletNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Item:</span>
              <span className="font-semibold text-slate-800">{itemName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Storage Location:</span>
              <span className="font-mono font-bold text-blue-600">{locationCode}</span>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <div className="leading-snug">
              This operation returns the pallet to Transfer Point A1 and removes it from warehouse stock immediately.
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 font-medium"
            >
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              data-testid="unload-cancel"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="unload-confirm"
              onClick={handleConfirmUnload}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-rose-700 focus:outline-hidden focus:ring-2 focus:ring-rose-500 disabled:opacity-50 transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Unloading...</span>
                </>
              ) : (
                <span>Confirm Unload</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
