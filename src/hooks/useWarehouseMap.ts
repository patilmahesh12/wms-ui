import { useState, useEffect, useRef, useCallback } from 'react';
import { WarehouseMapResponse } from '@/types';
import { warehouseApi, ApiError } from '@/api/client';

export interface UseWarehouseMapReturn {
  data: WarehouseMapResponse | null;
  isLoading: boolean;
  isPolling: boolean;
  pollingError: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

export function useWarehouseMap(pollIntervalMs = 3000): UseWarehouseMapReturn {
  const [data, setData] = useState<WarehouseMapResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [pollingError, setPollingError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const isFetchingRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchMap = useCallback(
    async (isInitial = false) => {
      // Prevent overlapping requests
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;

      if (!isInitial) {
        setIsPolling(true);
      }

      // Abort previous in-flight request if any
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const result = await warehouseApi.getMap(abortControllerRef.current.signal);
        if (isMountedRef.current) {
          setData(result);
          setPollingError(null);
          setLastUpdated(new Date());
          if (isInitial) {
            setIsLoading(false);
          }
        }
      } catch (err) {
        if (isMountedRef.current) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
          if (err instanceof ApiError) {
            setPollingError(err.message);
          } else {
            setPollingError('Failed to fetch map data. Retrying...');
          }
          if (isInitial) {
            setIsLoading(false);
          }
        }
      } finally {
        isFetchingRef.current = false;
        if (isMountedRef.current) {
          setIsPolling(false);
        }
      }
    },
    []
  );

  const scheduleNextPoll = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Do not poll if tab is hidden
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    timerRef.current = window.setTimeout(async () => {
      await fetchMap(false);
      if (isMountedRef.current) {
        scheduleNextPoll();
      }
    }, pollIntervalMs);
  }, [fetchMap, pollIntervalMs]);

  // Initial load and visibility-aware polling loop
  useEffect(() => {
    isMountedRef.current = true;

    // Initial fetch
    fetchMap(true).then(() => {
      if (isMountedRef.current) {
        scheduleNextPoll();
      }
    });

    // Handle tab visibility change
    const handleVisibilityChange = () => {
      if (!isMountedRef.current) return;

      if (document.hidden) {
        // Tab hidden: clear any scheduled poll
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      } else {
        // Tab became visible again: refetch immediately, then resume poll
        fetchMap(false).then(() => {
          if (isMountedRef.current) {
            scheduleNextPoll();
          }
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchMap, scheduleNextPoll]);

  const manualRefresh = useCallback(async () => {
    await fetchMap(false);
    scheduleNextPoll();
  }, [fetchMap, scheduleNextPoll]);

  return {
    data,
    isLoading,
    isPolling,
    pollingError,
    lastUpdated,
    refresh: manualRefresh,
  };
}
