import React, { useState, useEffect, useCallback } from 'react';
import { ShuttleData } from '@/types';
import { shuttleApi, ApiError } from '@/api/client';
import {
  Cpu,
  Battery,
  BatteryCharging,
  BatteryWarning,
  RotateCw,
  AlertTriangle,
  Loader2,
  Activity,
  CheckCircle2,
  Zap,
  Gauge,
  Radio,
  Clock,
  ShieldCheck,
} from 'lucide-react';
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
        setError('Failed to load shuttle telemetry. Please check API connection.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchShuttle();

    // Auto-refresh every 10 seconds while active
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchShuttle(false);
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [fetchShuttle]);


  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    switch (s) {
      case 'idle':
        return {
          label: 'Idle (Ready)',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600',
        };
      case 'moving':
        return {
          label: 'In Transit',
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: Activity,
          iconColor: 'text-blue-600',
        };
      case 'charging':
        return {
          label: 'Charging',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: Zap,
          iconColor: 'text-amber-600',
        };
      case 'error':
        return {
          label: 'Fault / Error',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: AlertTriangle,
          iconColor: 'text-rose-600',
        };
      default:
        return {
          label: status.toUpperCase(),
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          icon: Radio,
          iconColor: 'text-slate-600',
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Shuttle Telemetry
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time status, health, and battery telemetry for warehouse transport unit.
          </p>
        </div>

        {/* Polling / Refresh button */}
        <div className="flex items-center gap-3">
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
            onClick={() => fetchShuttle(true)}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh shuttle data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error state */}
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
            onClick={() => fetchShuttle(true)}
            className="text-xs font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Content */}
      {isLoading ? (
        <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-600">
            Querying shuttle telemetry...
          </p>
        </div>
      ) : shuttle ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Status & Telemetry Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Cpu className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Active Unit
                  </div>
                  <div
                    data-testid="shuttle-id"
                    className="font-mono text-2xl font-bold tracking-tight text-slate-900"
                  >
                    {shuttle.identifier}
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <div>
                {(() => {
                  const badge = getStatusBadge(shuttle.status);
                  const Icon = badge.icon;
                  return (
                    <span
                      data-testid="shuttle-status"
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider',
                        badge.bg
                      )}
                    >
                      <Icon className={cn('h-3.5 w-3.5', badge.iconColor)} />
                      {shuttle.status}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Battery Telemetry Section */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  {shuttle.battery_percent <= 20 ? (
                    <BatteryWarning className="h-5 w-5 text-rose-500" />
                  ) : shuttle.status.toLowerCase() === 'charging' ? (
                    <BatteryCharging className="h-5 w-5 text-amber-500" />
                  ) : (
                    <Battery className="h-5 w-5 text-emerald-500" />
                  )}
                  <span>Power Subsystem (Battery)</span>
                </div>
                <div
                  data-testid="shuttle-battery"
                  className={cn(
                    'font-mono text-2xl font-extrabold',
                    shuttle.battery_percent > 50
                      ? 'text-emerald-600'
                      : shuttle.battery_percent > 20
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  )}
                >
                  {shuttle.battery_percent}%
                </div>
              </div>

              {/* Styled Battery Meter */}
              <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 shadow-inner">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    shuttle.battery_percent > 50
                      ? 'bg-emerald-500'
                      : shuttle.battery_percent > 20
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  )}
                  style={{ width: `${Math.max(4, Math.min(100, shuttle.battery_percent))}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-slate-400 font-mono">
                <span>0% (Empty)</span>
                <span>50% (Nominal)</span>
                <span>100% (Full)</span>
              </div>
            </div>

            {/* Operating Metrics Grid */}
            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Gauge className="h-3.5 w-3.5 text-slate-400" />
                  <span>Max Payload</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-800">
                  1,500 kg
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Radio className="h-3.5 w-3.5 text-slate-400" />
                  <span>Rail Track</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-800">
                  A1 ↔ 5×5 Grid
                </div>
              </div>

              <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Health State</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-emerald-700">
                  NOMINAL
                </div>
              </div>
            </div>
          </div>

          {/* Operational Guidance Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              System Architecture
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Automated Guided Shuttle specifications
            </p>

            <ul className="mt-4 space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">
                  1
                </span>
                <span>
                  <strong>Autonomous Transfer:</strong> Loads move from Transfer Point A1 to designated coordinate storage slots immediately upon technician authorization.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">
                  2
                </span>
                <span>
                  <strong>Unload Retrieval:</strong> Unloading returns pallets to A1 and clears warehouse stock without manual tray operations.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">
                  3
                </span>
                <span>
                  <strong>Battery Management:</strong> Automated charge monitoring ensures continuous mission readiness between warehouse operations.
                </span>
              </li>
            </ul>

            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-800">
              <div className="font-semibold">Notice:</div>
              Hardware movement simulation is automated by the API backend; telemetry reflects live persistent state.
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
export default ShuttlePage;
