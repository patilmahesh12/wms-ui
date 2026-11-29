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

export type ShuttleStatus = 'idle' | 'moving' | 'charging' | 'error';

export interface ShuttleData {
  identifier: string;
  status: ShuttleStatus;
  battery_percent: number;
}
