import React, { useState, useEffect, useRef } from 'react';
import { WarehouseLocation, PalletLoadPayload } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { useToast } from '@/context/ToastContext';
import { X, PackagePlus, AlertCircle, Loader2 } from 'lucide-react';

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

  const dialogRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  // Sync initial destination when dialog opens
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

  // Handle Escape key to close dialog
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
        // Map structured field errors from API
        if (err.fields) {
          const apiFieldErrors: Record<string, string> = {};
          for (const [key, val] of Object.entries(err.fields)) {
            apiFieldErrors[key] = Array.isArray(val) ? val.join(' ') : String(val);
          }
          setFieldErrors((prev) => ({ ...prev, ...apiFieldErrors }));
        }

        // Show top-level message (including 409 conflicts)
        setGeneralError(err.message);

        // If the cell was occupied by someone else meanwhile, refresh map to update free locations
        if (err.code === 'location_occupied') {
          setGeneralError(`Location ${payload.destination} was just occupied in another session. Please choose another location.`);
          await onRefreshMap();
        }
      } else {
        setGeneralError('An unexpected network error occurred while loading pallet.');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h3 id="load-dialog-title" className="text-base font-bold text-slate-900">
                Load Pallet into Warehouse
              </h3>
              <p className="text-xs text-slate-500">
                Palletize at A1 and dispatch shuttle to designated storage location.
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

        {/* General Error Banner */}
        {generalError && (
          <div
            data-testid="load-error"
            role="alert"
            className="mx-6 mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <div className="font-medium leading-relaxed">{generalError}</div>
          </div>
        )}

        {/* Form Body */}
        <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Destination Location Select */}
          <div>
            <label
              htmlFor="load-destination"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
            >
              Destination Storage Location <span className="text-rose-500">*</span>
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
              className={`w-full rounded-xl border px-3 py-2 text-sm font-mono shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                fieldErrors.destination
                  ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                  : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
              }`}
            >
              {destination && !freeLocations.some((l) => l.code === destination) && (
                <option key={destination} value={destination}>
                  Location {destination} (Now Occupied)
                </option>
              )}
              {freeLocations.length === 0 && !destination ? (
                <option value="">No free storage locations available</option>
              ) : (
                freeLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    Location {loc.code} (Free Storage)
                  </option>
                ))
              )}
            </select>
            {fieldErrors.destination && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.destination}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Pallet Number */}
            <div>
              <label
                htmlFor="load-pallet-number"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
              >
                Pallet Number <span className="text-rose-500">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="load-pallet-number"
                data-testid="load-pallet-number"
                type="text"
                maxLength={50}
                placeholder="e.g. PLT-2001"
                value={palletNumber}
                onChange={(e) => {
                  setPalletNumber(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, pallet_number: '' }));
                }}
                disabled={isSubmitting}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                  fieldErrors.pallet_number
                    ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                    : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                }`}
              />
              {fieldErrors.pallet_number && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.pallet_number}</p>
              )}
            </div>

            {/* Barcode */}
            <div>
              <label
                htmlFor="load-barcode"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
              >
                Barcode <span className="text-rose-500">*</span>
              </label>
              <input
                id="load-barcode"
                data-testid="load-barcode"
                type="text"
                maxLength={50}
                placeholder="e.g. BC-2001"
                value={barcode}
                onChange={(e) => {
                  setBarcode(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, barcode: '' }));
                }}
                disabled={isSubmitting}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                  fieldErrors.barcode
                    ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                    : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                }`}
              />
              {fieldErrors.barcode && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.barcode}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Item Name */}
            <div className="sm:col-span-2">
              <label
                htmlFor="load-item"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
              >
                Item / Product Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="load-item"
                data-testid="load-item"
                type="text"
                maxLength={200}
                placeholder="e.g. Precision Gears"
                value={itemName}
                onChange={(e) => {
                  setItemName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, item_name: '' }));
                }}
                disabled={isSubmitting}
                className={`w-full rounded-xl border px-3 py-2 text-sm shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                  fieldErrors.item_name
                    ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                    : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                }`}
              />
              {fieldErrors.item_name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.item_name}</p>
              )}
            </div>

            {/* Quantity */}
            <div>
              <label
                htmlFor="load-quantity"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
              >
                Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                id="load-quantity"
                data-testid="load-quantity"
                type="number"
                min="1"
                max="100000"
                step="1"
                placeholder="1 - 100000"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, quantity: '' }));
                }}
                disabled={isSubmitting}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                  fieldErrors.quantity
                    ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                    : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                }`}
              />
              {fieldErrors.quantity && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.quantity}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="load-submit"
              disabled={isSubmitting || freeLocations.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Transferring...</span>
                </>
              ) : (
                <span>Load Pallet</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
