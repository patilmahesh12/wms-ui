import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DashboardData } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  RotateCw,
  AlertTriangle,
  PackageCheck,
  CheckCircle2,
  Boxes,
  Percent,
  Clock,
  Layers,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
} from 'lucide-react';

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
          setError('Failed to fetch dashboard analytics. Retrying...');
        }
        setIsLoading(false);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  // 10-second visibility-aware polling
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

  // Format oldest pallet age seconds into readable human string
  const formatAge = (seconds: number | null | undefined): string => {
    if (seconds === null || seconds === undefined || seconds < 0) return '—';
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ${minutes % 60}m`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h`;
  };

  const formatDateLabel = (isoDate: string): string => {
    try {
      const parts = isoDate.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
      return isoDate;
    } catch {
      return isoDate;
    }
  };

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString(undefined, {
        dateStyle: 'short',
        timeStyle: 'medium',
      });
    } catch {
      return dateStr;
    }
  };

  const formatChartData = data?.history.map((item, index) => ({
    ...item,
    formattedDate: formatDateLabel(item.date) + (index === (data?.history.length ?? 0) - 1 ? ' (Today)' : ''),
  })) ?? [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Auditor Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Capacity trends, 7-day historical audit snapshots, and active stock inventory.
          </p>
        </div>

        {/* Polling status & manual refresh */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          {lastUpdated && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>
                Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh dashboard data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            className="text-xs font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {isLoading ? (
        <div className="flex h-96 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-600">
            Calculating capacity metrics and loading 7-day historical audit log...
          </p>
        </div>
      ) : data ? (
        <>
          {/* Current Stats Cards */}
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
                  data-testid="dashboard-occupied"
                  className="font-mono text-2xl font-bold tracking-tight text-rose-950 sm:text-3xl"
                >
                  {data.current.occupied}
                </span>
                <span className="text-xs text-rose-600">cells</span>
              </div>
              <p className="mt-1 text-xs text-rose-700/80">Active pallets stored</p>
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
                  data-testid="dashboard-free"
                  className="font-mono text-2xl font-bold tracking-tight text-emerald-950 sm:text-3xl"
                >
                  {data.current.free}
                </span>
                <span className="text-xs text-emerald-600">cells</span>
              </div>
              <p className="mt-1 text-xs text-emerald-700/80">Available storage</p>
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
                <span
                  data-testid="dashboard-total"
                  className="font-mono text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                >
                  {data.current.total_storage}
                </span>
                <span className="text-xs text-slate-500">cells</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">Excludes Transfer A1</p>
            </div>

            {/* Occupancy Percent */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Occupancy
                </span>
                <Percent className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span
                  data-testid="dashboard-percent"
                  className="font-mono text-2xl font-bold tracking-tight text-blue-950 sm:text-3xl"
                >
                  {data.current.occupancy_percent}%
                </span>
              </div>
              <p className="mt-1 text-xs text-blue-700/80">Storage utilization</p>
            </div>
          </div>

          {/* 7-Day Historical Occupancy Chart */}
          <div
            data-testid="dashboard-chart"
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                  7-Day Storage Occupancy & Capacity History
                </h2>
                <p className="text-xs text-slate-500">
                  Stacked daily breakdown showing occupied vs. free capacity over the 7 days ending today.
                </p>
              </div>
              <div className="mt-2 sm:mt-0 flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-xs bg-rose-500" />
                  Occupied
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-xs bg-emerald-500" />
                  Free
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={formatChartData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="formattedDate"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 24]}
                    ticks={[0, 6, 12, 18, 24]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload as { date: string; occupied: number; free: number };
                        return (
                          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs space-y-1">
                            <p className="font-semibold text-slate-900">{d.date}</p>
                            <p className="text-rose-600">Occupied: {d.occupied} cells</p>
                            <p className="text-emerald-600">Free: {d.free} cells</p>
                            <p className="text-slate-400 border-t border-slate-100 pt-1 font-mono">
                              Total: 24 storage cells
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
                    fill="#f43f5e"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="free"
                    name="Free"
                    stackId="capacity"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Required one-line definition explanation */}
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 italic text-center sm:text-left">
              End-of-day storage counts; today is live; transfer point A1 excluded (each day totals 24 capacity).
            </p>

            {/* Accessible screen-reader table alternative */}
            <details className="mt-3 text-xs text-slate-500">
              <summary className="cursor-pointer hover:text-slate-700">
                View accessible tabular data
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-[11px] border-collapse" aria-label="7-Day Historical Occupancy Breakdown">
                  <thead>
                    <tr className="border-b border-slate-200 font-semibold text-slate-700">
                      <th className="py-1 px-2">Date</th>
                      <th className="py-1 px-2">Occupied</th>
                      <th className="py-1 px-2">Free</th>
                      <th className="py-1 px-2">Total Storage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.history.map((h) => (
                      <tr key={h.date} className="border-b border-slate-100">
                        <td className="py-1 px-2 font-mono">{h.date}</td>
                        <td className="py-1 px-2 text-rose-700">{h.occupied}</td>
                        <td className="py-1 px-2 text-emerald-700">{h.free}</td>
                        <td className="py-1 px-2 text-slate-600">24</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          {/* Key Metrics: Total Units & Oldest Pallet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Units In Stock
                </span>
                <div className="mt-1 font-mono text-3xl font-extrabold text-slate-900">
                  {data.total_units.toLocaleString()}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Sum of all loaded pallet quantities</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Layers className="h-6 w-6" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Oldest Pallet Age
                </span>
                <div className="mt-1 font-mono text-3xl font-extrabold text-indigo-950">
                  {formatAge(data.oldest_pallet_age_seconds)}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Time since oldest in-stock pallet was loaded</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Clock className="h-6 w-6" />
              </div>
            </div>
          </div>

          {/* In-Stock Pallet Table */}
          <div
            data-testid="dashboard-pallet-table"
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                  Active Stock Pallets ({data.pallets.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Currently stored inventory items with destination coordinates and load timestamps.
                </p>
              </div>
            </div>

            {data.pallets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No pallets currently in warehouse storage.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="py-3 px-3">Location</th>
                      <th className="py-3 px-3">Pallet Number</th>
                      <th className="py-3 px-3">Item / Product</th>
                      <th className="py-3 px-3 text-right">Quantity</th>
                      <th className="py-3 px-3">Loaded At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.pallets.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-3">
                          <span className="inline-block rounded-md bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-800">
                            {p.code || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-slate-900">
                          {p.pallet_number}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {p.item_name}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {p.quantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500">
                          {formatDateTime(p.loaded_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 10 Most Recent Stock Events */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-slate-500" />
                  Recent Stock Events (Audit Log)
                </h2>
                <p className="text-xs text-slate-500">
                  Last 10 load and unload transactions with staff attribution.
                </p>
              </div>
            </div>

            {data.recent_events.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No recent stock events recorded.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Pallet</th>
                      <th className="py-2.5 px-3">Item</th>
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3">Performed By</th>
                      <th className="py-2.5 px-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.recent_events.map((evt) => (
                      <tr key={evt.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold text-[11px] uppercase tracking-wide ${
                              evt.event_type === 'load'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {evt.event_type === 'load' ? (
                              <ArrowUpRight className="h-3 w-3" />
                            ) : (
                              <ArrowDownLeft className="h-3 w-3" />
                            )}
                            {evt.event_type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          {evt.pallet_number}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 font-medium">
                          {evt.item_name}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-blue-600">
                          {evt.location_code}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {evt.performed_by || 'System / Seed'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {formatDateTime(evt.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};
export default DashboardPage;
