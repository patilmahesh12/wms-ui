import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DashboardData } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import { formatPalletAge, formatHumanDateTime, formatShortDate } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { RotateCw, AlertTriangle } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchDashboard = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }
    setError(null);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const result = await warehouseApi.getDashboard(abortControllerRef.current.signal);
      if (isMountedRef.current) {
        setData(result);
        setLastUpdated(new Date());
        setIsLoading(false);
      }
    } catch (err) {
      if (isMountedRef.current) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Unable to load dashboard analytics. Check connection and retry.');
        }
        setIsLoading(false);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    fetchDashboard(false);

    let timer: number | null = null;

    const scheduleNext = () => {
      if (timer) window.clearTimeout(timer);
      if (typeof document !== 'undefined' && document.hidden) return;

      timer = window.setTimeout(async () => {
        await fetchDashboard(false);
        if (isMountedRef.current) {
          scheduleNext();
        }
      }, 10000);
    };

    scheduleNext();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboard(false);
        scheduleNext();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchDashboard]);

  const formatTime = (date: Date | null) => {
    if (!date) return '—';
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatChartData =
    data?.history.map((item, index) => ({
      ...item,
      formattedDate:
        formatShortDate(item.date) +
        (index === (data?.history.length ?? 0) - 1 ? ' (Today)' : ''),
    })) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditor Dashboard"
        description="Current storage utilization, 7-day occupancy history, and active pallet ledger."
        actions={
          <>
            <span className="font-mono text-[13px] text-[var(--text-muted)] tabular-nums">
              Updated {formatTime(lastUpdated)}
            </span>
            <button
              type="button"
              onClick={() => fetchDashboard(true)}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh dashboard data"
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
            onClick={() => fetchDashboard(true)}
            className="btn-base btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="panel p-8 text-center text-[15px] text-[var(--text-muted)]">
          Loading dashboard metrics...
        </div>
      ) : !data ? (
        <div className="panel p-8 text-center space-y-3">
          <p className="text-[15px] text-[var(--text-muted)]">No dashboard data available.</p>
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            className="btn-base btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Top KPI Row: 4 across on desktop, 2 across on mobile, 20px padding */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="panel p-5">
              <div
                data-testid="dashboard-occupied"
                className="font-mono text-[36px] sm:text-[40px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
              >
                {data.current.occupied}
              </div>
              <div className="mt-2 text-[14px] text-[var(--text-muted)]">Occupied cells</div>
            </div>

            <div className="panel p-5">
              <div
                data-testid="dashboard-free"
                className="font-mono text-[36px] sm:text-[40px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
              >
                {data.current.free}
              </div>
              <div className="mt-2 text-[14px] text-[var(--text-muted)]">Free capacity</div>
            </div>

            <div className="panel p-5">
              <div
                data-testid="dashboard-total"
                className="font-mono text-[36px] sm:text-[40px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
              >
                {data.current.total_storage}
              </div>
              <div className="mt-2 text-[14px] text-[var(--text-muted)]">Total storage</div>
            </div>

            <div className="panel p-5">
              <div
                data-testid="dashboard-percent"
                className="font-mono text-[36px] sm:text-[40px] font-semibold leading-none text-[var(--text-primary)] tabular-nums"
              >
                {data.current.occupancy_percent}%
              </div>
              <div className="mt-2 text-[14px] text-[var(--text-muted)]">Utilization</div>
            </div>
          </div>

          {/* Chart (left, wider) + Compact Stock Summary (right) on desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* 7-Day Historical Occupancy Chart */}
            <section data-testid="dashboard-chart" className="panel p-5 lg:col-span-2">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
                    7-day storage occupancy
                  </h2>
                  <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                    Stacked occupied and free storage cells per day.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[14px] text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-[2px] bg-[#b83b3b]" aria-hidden="true" />
                    Occupied
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-[2px] bg-[#2e7d4f]" aria-hidden="true" />
                    Free
                  </span>
                </div>
              </div>

              <div className="h-[280px] sm:h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={formatChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5de" />
                    <XAxis
                      dataKey="formattedDate"
                      tick={{ fontSize: 13, fill: '#5f5c55' }}
                      axisLine={{ stroke: '#d6d3cb' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 24]}
                      ticks={[0, 6, 12, 18, 24]}
                      tick={{ fontSize: 13, fill: '#5f5c55' }}
                      axisLine={{ stroke: '#d6d3cb' }}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload as {
                            date: string;
                            occupied: number;
                            free: number;
                          };
                          return (
                            <div className="panel p-3 text-[14px] space-y-1">
                              <p className="font-mono font-semibold text-[var(--text-primary)]">
                                {formatShortDate(d.date)}
                              </p>
                              <p className="font-mono text-[var(--map-occupied-text)] tabular-nums">
                                Occupied: {d.occupied}
                              </p>
                              <p className="font-mono text-[var(--map-free-text)] tabular-nums">
                                Free: {d.free}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="occupied"
                      name="Occupied"
                      stackId="capacity"
                      fill="#b83b3b"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="free"
                      name="Free"
                      stackId="capacity"
                      fill="#2e7d4f"
                      radius={[2, 2, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-[13px] text-[var(--text-muted)]">
                End-of-day storage counts in Asia/Kolkata; today is live; transfer point A1 is excluded so each day totals 24 cells.
              </p>

              <details className="mt-3 text-[14px] text-[var(--text-secondary)]">
                <summary className="cursor-pointer font-medium hover:text-[var(--text-primary)]">
                  Daily counts table
                </summary>
                <div className="mt-2 overflow-x-auto">
                  <table
                    className="w-full text-left text-[14px] border-collapse"
                    aria-label="7-Day Historical Occupancy Breakdown"
                  >
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[13px] font-semibold text-[var(--text-secondary)]">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3 text-right">Occupied</th>
                        <th className="py-2 px-3 text-right">Free</th>
                        <th className="py-2 px-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {data.history.map((h) => (
                        <tr key={h.date} className="h-11">
                          <td className="py-2 px-3 font-mono text-[14px]">{formatShortDate(h.date)}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{h.occupied}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{h.free}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">24</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>

            {/* Stock Summary Panel */}
            <section className="panel p-5 space-y-5">
              <div>
                <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
                  Stock summary
                </h2>
                <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                  Active inventory totals across stored pallets.
                </p>
              </div>

              <div className="space-y-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-4">
                <div>
                  <div className="font-mono text-[36px] font-semibold leading-none text-[var(--text-primary)] tabular-nums">
                    {data.total_units.toLocaleString()}
                  </div>
                  <div className="mt-2 text-[14px] text-[var(--text-muted)]">
                    Total units in stock
                  </div>
                </div>

                <div className="pt-4">
                  <div className="font-mono text-[36px] font-semibold leading-none text-[var(--text-primary)] tabular-nums">
                    {formatPalletAge(data.oldest_pallet_age_seconds)}
                  </div>
                  <div className="mt-2 text-[14px] text-[var(--text-muted)]">
                    Oldest pallet dwell age
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Active Stock Pallets Table */}
          <section className="space-y-3">
            <div>
              <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
                In-stock pallets ({data.pallets.length})
              </h2>
              <p className="text-[14px] text-[var(--text-muted)]">
                Active inventory currently held in warehouse storage cells.
              </p>
            </div>

            <div data-testid="dashboard-pallet-table" className="panel overflow-hidden">
              {data.pallets.length === 0 ? (
                <div className="p-6 text-center text-[15px] text-[var(--text-muted)]">
                  No pallets currently stored in warehouse cells.
                </div>
              ) : (
                <div className="max-h-[440px] overflow-auto">
                  <table className="w-full min-w-[600px] text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--text-secondary)]">
                      <tr className="h-11">
                        <th className="py-2.5 px-4">Cell</th>
                        <th className="py-2.5 px-4">Pallet number</th>
                        <th className="py-2.5 px-4">Item</th>
                        <th className="py-2.5 px-4 text-right">Quantity</th>
                        <th className="py-2.5 px-4 text-right">Loaded</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[15px]">
                      {data.pallets.map((p) => (
                        <tr key={p.id} className="h-12 even:bg-[#faf9f6] hover:bg-[var(--bg-subtle)]">
                          <td className="py-3 px-4 font-mono font-semibold text-[var(--text-primary)]">
                            {p.code || '—'}
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)]">
                            {p.pallet_number}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-primary)]">{p.item_name}</td>
                          <td className="py-3 px-4 text-right font-mono font-medium text-[var(--text-primary)] tabular-nums">
                            {p.quantity.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[14px] text-[var(--text-muted)] tabular-nums">
                            {formatHumanDateTime(p.loaded_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Recent Stock Events Table */}
          <section className="space-y-3">
            <div>
              <h2 className="text-[19px] font-semibold text-[var(--text-primary)]">
                Recent stock events
              </h2>
              <p className="text-[14px] text-[var(--text-muted)]">
                Last 10 load and unload movements with operator attribution.
              </p>
            </div>

            <div className="panel overflow-hidden">
              {data.recent_events.length === 0 ? (
                <div className="p-6 text-center text-[15px] text-[var(--text-muted)]">
                  No recent stock events recorded.
                </div>
              ) : (
                <div className="max-h-[440px] overflow-auto">
                  <table className="w-full min-w-[660px] text-left border-collapse">
                    <thead className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--text-secondary)]">
                      <tr className="h-11">
                        <th className="py-2.5 px-4">Action</th>
                        <th className="py-2.5 px-4">Pallet</th>
                        <th className="py-2.5 px-4">Item</th>
                        <th className="py-2.5 px-4">Cell</th>
                        <th className="py-2.5 px-4">Operator</th>
                        <th className="py-2.5 px-4 text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[15px]">
                      {data.recent_events.map((evt) => (
                        <tr key={evt.id} className="h-12 even:bg-[#faf9f6] hover:bg-[var(--bg-subtle)]">
                          <td className="py-3 px-4">
                            <span
                              className={`font-mono text-[13px] font-semibold uppercase ${
                                evt.event_type === 'load'
                                  ? 'text-[var(--map-free-text)]'
                                  : 'text-[var(--map-occupied-text)]'
                              }`}
                            >
                              {evt.event_type}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)]">
                            {evt.pallet_number}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-primary)]">{evt.item_name}</td>
                          <td className="py-3 px-4 font-mono font-semibold text-[var(--text-primary)]">
                            {evt.location_code}
                          </td>
                          <td className="py-3 px-4 font-mono text-[14px] text-[var(--text-secondary)]">
                            {evt.performed_by || 'Seeded'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[14px] text-[var(--text-muted)] tabular-nums">
                            {formatHumanDateTime(evt.timestamp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
export default DashboardPage;
