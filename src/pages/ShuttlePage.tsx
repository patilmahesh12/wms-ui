import React, { useState, useEffect, useCallback } from 'react';
import { ShuttleData } from '@/types';
import { shuttleApi, ApiError } from '@/api/client';
import { PageHeader } from '@/components/layout/PageHeader';
import { RotateCw, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ShuttlePage: React.FC = () => {
  const [shuttle, setShuttle] = useState<ShuttleData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchShuttle = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) {
      setIsRefreshing(true);
    }
    setError(null);
    try {
      const data = await shuttleApi.getShuttle();
      setShuttle(data);
      setLastUpdated(new Date());
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load shuttle telemetry. Check API connection and retry.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchShuttle();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchShuttle(false);
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [fetchShuttle]);

  const getStatusMeta = (status: string) => {
    const s = status.toLowerCase();
    switch (s) {
      case 'idle':
        return { dotClass: 'bg-[#2e7d4f]', label: status };
      case 'moving':
      case 'transferring':
        return { dotClass: 'bg-[var(--accent)]', label: status };
      case 'charging':
        return { dotClass: 'bg-[#b7791f]', label: status };
      case 'error':
      case 'maintenance':
        return { dotClass: 'bg-[var(--danger)]', label: status };
      default:
        return { dotClass: 'bg-[var(--text-muted)]', label: status };
    }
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
        title="Shuttle Status"
        description="Operational state and battery charge for the automated floor shuttle."
        actions={
          <>
            <span className="font-mono text-[13px] text-[var(--text-muted)] tabular-nums">
              Updated {formatTime(lastUpdated)}
            </span>
            <button
              type="button"
              onClick={() => fetchShuttle(true)}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh shuttle data"
              className="btn-base btn-secondary btn-sm"
            >
              <RotateCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-[15px] text-[var(--danger-text)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchShuttle(true)}
            className="btn-base btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="panel p-8 text-center text-[15px] text-[var(--text-muted)]">
          Loading shuttle telemetry...
        </div>
      ) : !shuttle ? (
        <div className="panel p-8 text-center space-y-3">
          <p className="text-[15px] text-[var(--text-muted)]">No shuttle telemetry available.</p>
          <button
            type="button"
            onClick={() => fetchShuttle(true)}
            className="btn-base btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Primary Key-Value Card */}
          <div className="panel p-5 lg:col-span-2 space-y-5">
            <dl className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between py-3.5">
                <dt className="text-[14px] font-medium text-[var(--text-muted)]">
                  Unit identifier
                </dt>
                <dd
                  data-testid="shuttle-id"
                  className="font-mono text-[20px] font-semibold text-[var(--text-primary)]"
                >
                  {shuttle.identifier}
                </dd>
              </div>

              <div className="flex items-center justify-between py-3.5">
                <dt className="text-[14px] font-medium text-[var(--text-muted)]">
                  Status
                </dt>
                <dd
                  data-testid="shuttle-status"
                  className="inline-flex items-center gap-2 text-[16px] font-medium capitalize text-[var(--text-primary)]"
                >
                  {(() => {
                    const meta = getStatusMeta(shuttle.status);
                    return (
                      <>
                        <span
                          className={cn('inline-block h-2.5 w-2.5 rounded-full', meta.dotClass)}
                          aria-hidden="true"
                        />
                        <span>{meta.label}</span>
                      </>
                    );
                  })()}
                </dd>
              </div>

              <div className="py-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <dt className="text-[14px] font-medium text-[var(--text-muted)]">
                    Battery charge
                  </dt>
                  <dd
                    data-testid="shuttle-battery"
                    className="font-mono text-[22px] font-semibold text-[var(--text-primary)] tabular-nums"
                  >
                    {shuttle.battery_percent}%
                  </dd>
                </div>

                <div className="h-3 w-full overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                  <div
                    className={cn(
                      'h-full transition-all duration-300',
                      shuttle.battery_percent > 50
                        ? 'bg-[var(--accent)]'
                        : shuttle.battery_percent > 20
                        ? 'bg-[#b7791f]'
                        : 'bg-[var(--danger)]'
                    )}
                    style={{ width: `${Math.max(2, Math.min(100, shuttle.battery_percent))}%` }}
                  />
                </div>
              </div>
            </dl>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-[14px]">
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <dt className="text-[13px] text-[var(--text-muted)]">Track</dt>
                <dd className="mt-1 font-mono text-[15px] font-medium text-[var(--text-primary)]">
                  A1 ↔ 5×5 Grid
                </dd>
              </div>
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <dt className="text-[13px] text-[var(--text-muted)]">Max payload</dt>
                <dd className="mt-1 font-mono text-[15px] font-medium text-[var(--text-primary)] tabular-nums">
                  1,500 kg
                </dd>
              </div>
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <dt className="text-[13px] text-[var(--text-muted)]">Dispatch mode</dt>
                <dd className="mt-1 text-[15px] font-medium text-[var(--text-primary)]">
                  Immediate transfer
                </dd>
              </div>
            </dl>
          </div>

          {/* Operating Notes */}
          <div className="panel p-5 space-y-3">
            <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
              Transfer rules
            </h2>
            <dl className="space-y-4 text-[14px] text-[var(--text-secondary)]">
              <div>
                <dt className="font-semibold text-[var(--text-primary)]">Inbound load</dt>
                <dd className="mt-0.5">
                  Moves pallet from transfer point A1 directly to the target free storage cell.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--text-primary)]">Outbound unload</dt>
                <dd className="mt-0.5">
                  Retrieves pallet to A1 and removes it from active stock immediately.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
export default ShuttlePage;
