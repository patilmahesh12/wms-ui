export type UserRole = 'admin' | 'auditor' | 'technician';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  is_active?: boolean;
  date_joined?: string;
  last_login?: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: number;
    username: string;
    role: UserRole;
  };
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[] | string>;
  };
}

export interface PalletSummary {
  id: number;
  pallet_number: string;
  item_name: string;
  quantity: number;
}

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: PalletSummary | null;
}

export interface WarehouseMapCounts {
  occupied: number;
  free: number;
  total_storage: number;
}

export interface WarehouseMapResponse {
  locations: WarehouseLocation[];
  counts: WarehouseMapCounts;
}

export interface PalletDetail {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location: string | null;
  status: 'in_stock' | 'removed';
  loaded_at: string;
  loaded_by: string | null;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export interface PalletLoadPayload {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  destination: string;
}

export type ShuttleStatus = 'idle' | 'moving' | 'charging' | 'error';

export interface ShuttleData {
  identifier: string;
  status: ShuttleStatus;
  battery_percent: number;
}

export interface DashboardCurrent {
  occupied: number;
  free: number;
  total_storage: number;
  occupancy_percent: number;
}

export interface DashboardHistoryDay {
  date: string;
  occupied: number;
  free: number;
}

export interface DashboardPallet {
  id: number;
  code: string | null;
  pallet_number: string;
  item_name: string;
  quantity: number;
  loaded_at: string;
}

export interface StockEvent {
  id: number;
  event_type: 'load' | 'unload';
  pallet_number: string;
  item_name: string;
  location_code: string;
  performed_by: string | null;
  timestamp: string;
}

export interface DashboardData {
  current: DashboardCurrent;
  history: DashboardHistoryDay[];
  pallets: DashboardPallet[];
  total_units: number;
  oldest_pallet_age_seconds: number | null;
  recent_events: StockEvent[];
}

export interface UserCreatePayload {
  username: string;
  password: string;
  role: 'auditor' | 'technician';
}

export interface UserUpdatePayload {
  role?: 'auditor' | 'technician';
  is_active?: boolean;
}

export interface SetPasswordPayload {
  password: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
