import React, { useState, useEffect, useRef } from 'react';
import { WarehouseLocation, PalletLoadPayload } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import { X, Loader2 } from 'lucide-react';

interface LoadPalletDialogProps {
  isOpen: boolean;
  freeLocations: WarehouseLocation[];
  initialDestination?: string;
  onClose: () => void;
  onSuccess: (loadedPalletNumber: string, destinationCode: string) => void;
  onRefreshMap: () => Promise<void>;
}

export const LoadPalletDialog: React.FC<LoadPalletDialogProps> = ({
  isOpen,
  freeLocations,
  initialDestination,
  onClose,
  onSuccess,
  onRefreshMap,
}) => {
  const { showSuccess } = useToast();

  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [destination, setDestination] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setGeneralError(null);
      setFieldErrors({});
      if (initialDestination) {
        setDestination(initialDestination);
      } else if (freeLocations.length > 0) {
        setDestination(freeLocations[0].code);
      }
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 50);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialDestination, freeLocations]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    const trimmedPallet = palletNumber.trim();
    if (!trimmedPallet) {
      errors.pallet_number = 'Pallet number is required.';
    } else if (trimmedPallet.length > 50) {
      errors.pallet_number = 'Pallet number cannot exceed 50 characters.';
    }

    const trimmedBarcode = barcode.trim();
    if (!trimmedBarcode) {
      errors.barcode = 'Barcode is required.';
    } else if (trimmedBarcode.length > 50) {
      errors.barcode = 'Barcode cannot exceed 50 characters.';
    }

    const trimmedItem = itemName.trim();
    if (!trimmedItem) {
      errors.item_name = 'Item name is required.';
    } else if (trimmedItem.length > 200) {
      errors.item_name = 'Item name cannot exceed 200 characters.';
    }

    const trimmedQty = quantity.trim();
    if (!trimmedQty) {
      errors.quantity = 'Quantity is required.';
    } else {
      const num = Number(trimmedQty);
      if (!Number.isInteger(num) || num < 1 || num > 100000) {
        errors.quantity = 'Quantity must be a whole integer between 1 and 100,000.';
      }
    }

    const trimmedDest = destination.trim().toUpperCase();
    if (!trimmedDest) {
      errors.destination = 'Destination storage location is required.';
    } else if (trimmedDest === 'A1') {
      errors.destination = 'Transfer point A1 cannot be used for storage.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    const payload: PalletLoadPayload = {
      pallet_number: palletNumber.trim(),
      barcode: barcode.trim(),
      item_name: itemName.trim(),
      quantity: parseInt(quantity.trim(), 10),
      destination: destination.trim().toUpperCase(),
    };

    try {
      await warehouseApi.loadPallet(payload);
      showSuccess(`Pallet ${payload.pallet_number} loaded to ${payload.destination}`);
      onSuccess(payload.pallet_number, payload.destination);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) {
          const apiFieldErrors: Record<string, string> = {};
          for (const [key, val] of Object.entries(err.fields)) {
            apiFieldErrors[key] = Array.isArray(val) ? val.join(' ') : String(val);
          }
          setFieldErrors((prev) => ({ ...prev, ...apiFieldErrors }));
        }

        setGeneralError(err.message);

        if (err.code === 'location_occupied') {
          setGeneralError(
            `Location ${payload.destination} was occupied in another session. Select a free cell and retry.`
          );
          await onRefreshMap();
        }
      } else {
        setGeneralError('Network error while loading pallet. Check your connection and retry.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-dialog-title"
      data-testid="load-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="panel w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
          <div>
            <h3 id="load-dialog-title" className="text-[18px] font-semibold text-[var(--text-primary)]">
              Load pallet
            </h3>
            <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
              Receive at transfer point A1 and dispatch shuttle to storage.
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

        {/* General Error Banner */}
        {generalError && (
          <div
            data-testid="load-error"
            role="alert"
            className="mx-5 mt-4 rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3.5 text-[15px] text-[var(--danger-text)]"
          >
            {generalError}
          </div>
        )}

        {/* Two-column desktop form */}
        <form noValidate onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Destination Location */}
            <div>
              <label
                htmlFor="load-destination"
                className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Destination cell <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                id="load-destination"
                data-testid="load-destination"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, destination: '' }));
                }}
                disabled={isSubmitting}
                className={`input-control font-mono ${
                  fieldErrors.destination ? 'input-control-error' : ''
                }`}
              >
                {destination && !freeLocations.some((l) => l.code === destination) && (
                  <option key={destination} value={destination}>
                    {destination} (Occupied)
                  </option>
                )}
                {freeLocations.length === 0 && !destination ? (
                  <option value="">No free cells available</option>
                ) : (
                  freeLocations.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.code} (Free)
                    </option>
                  ))
                )}
              </select>
              {fieldErrors.destination && (
                <p className="mt-1 text-[13px] text-[var(--danger-text)]">{fieldErrors.destination}</p>
              )}
            </div>

            {/* Quantity */}
            <div>
              <label
                htmlFor="load-quantity"
                className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Quantity <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="load-quantity"
                data-testid="load-quantity"
                type="number"
                min="1"
                max="100000"
                step="1"
                placeholder="1 – 100000"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, quantity: '' }));
                }}
                disabled={isSubmitting}
                className={`input-control font-mono tabular-nums ${
                  fieldErrors.quantity ? 'input-control-error' : ''
                }`}
              />
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">Whole number 1–100,000</p>
              {fieldErrors.quantity && (
                <p className="mt-0.5 text-[13px] text-[var(--danger-text)]">{fieldErrors.quantity}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Pallet Number */}
            <div>
              <label
                htmlFor="load-pallet-number"
                className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Pallet number <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="load-pallet-number"
                data-testid="load-pallet-number"
                type="text"
                maxLength={50}
                placeholder="PLT-1001"
                value={palletNumber}
                onChange={(e) => {
                  setPalletNumber(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, pallet_number: '' }));
                }}
                disabled={isSubmitting}
                className={`input-control font-mono ${
                  fieldErrors.pallet_number ? 'input-control-error' : ''
                }`}
              />
              {fieldErrors.pallet_number && (
                <p className="mt-1 text-[13px] text-[var(--danger-text)]">{fieldErrors.pallet_number}</p>
              )}
            </div>

            {/* Barcode */}
            <div>
              <label
                htmlFor="load-barcode"
                className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Barcode <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="load-barcode"
                data-testid="load-barcode"
                type="text"
                maxLength={50}
                placeholder="BC-90001"
                value={barcode}
                onChange={(e) => {
                  setBarcode(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, barcode: '' }));
                }}
                disabled={isSubmitting}
                className={`input-control font-mono ${
                  fieldErrors.barcode ? 'input-control-error' : ''
                }`}
              />
              {fieldErrors.barcode && (
                <p className="mt-1 text-[13px] text-[var(--danger-text)]">{fieldErrors.barcode}</p>
              )}
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label
              htmlFor="load-item"
              className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Item / product name <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              id="load-item"
              data-testid="load-item"
              type="text"
              maxLength={200}
              placeholder="Precision Steel Bearings"
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, item_name: '' }));
              }}
              disabled={isSubmitting}
              className={`input-control ${
                fieldErrors.item_name ? 'input-control-error' : ''
              }`}
            />
            {fieldErrors.item_name && (
              <p className="mt-1 text-[13px] text-[var(--danger-text)]">{fieldErrors.item_name}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-base btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="load-submit"
              disabled={isSubmitting || freeLocations.length === 0}
              className="btn-base btn-primary"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Loading...</span>
                </>
              ) : (
                <span>Load pallet</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
