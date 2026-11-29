import React from 'react';
import { CheckCircle2, PackageCheck, ArrowDownUp } from 'lucide-react';

export const MapLegend: React.FC = () => {
  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-6 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 text-xs sm:text-sm text-slate-700 shadow-2xs">
      <span className="font-semibold text-slate-900">Map Legend:</span>

      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-emerald-950">Free Storage</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-rose-500 bg-rose-100 text-rose-800">
          <PackageCheck className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-rose-950">Occupied Storage</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-blue-500 bg-blue-100 text-blue-800">
          <ArrowDownUp className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-blue-950">Transfer Point A1</span>
      </div>
    </div>
  );
};
