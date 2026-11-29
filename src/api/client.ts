import {
  AuthResponse,
  User,
  WarehouseMapResponse,
  PalletDetail,
  ShuttleData,
  ApiErrorResponse,
  PalletLoadPayload,
  DashboardData,
  UserCreatePayload,
  UserUpdatePayload,
  SetPasswordPayload,
} from '@/types';

// API base URL configured at build/dev time or fallback
export const API_BASE_URL = (
  (typeof __API_BASE_URL__ !== 'undefined' ? __API_BASE_URL__ : '') ||
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export class ApiError extends Error {
  code: string;
  status: number;
  fields?: Record<string, string[] | string>;

  constructor(message: string, code = 'error', status = 400, fields?: Record<string, string[] | string>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

// Token management in localStorage
const TOKEN_KEY = 'wms_token';
const USER_KEY = 'wms_user';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

// Event listener for unauthorized session expiration
export const AUTH_UNAUTHORIZED_EVENT = 'wms:auth:unauthorized';

function notifyUnauthorized() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  // When running on local dev server (port 5173) against local API (port 8000), use Vite's proxy to avoid local CORS blocks
  const isLocalDevProxy =
    typeof window !== 'undefined' &&
    window.location.port === '5173' &&
    (!API_BASE_URL || API_BASE_URL.includes('127.0.0.1:8000') || API_BASE_URL.includes('localhost:8000'));

  const url = isLocalDevProxy ? cleanEndpoint : `${API_BASE_URL}${cleanEndpoint}`;
  const token = getStoredToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (!options.skipAuth && token) {
    headers['Authorization'] = `Token ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    // If direct fetch fails (e.g. CORS blocked in local dev environment), fallback to proxied relative URL
    if (typeof window !== 'undefined' && url.startsWith('http')) {
      try {
        response = await fetch(cleanEndpoint, {
          ...options,
          headers,
        });
      } catch {
        throw new ApiError(
          'Unable to connect to the warehouse API server. Please check your network connection or verify that the API is running.',
          'network_error',
          0
        );
      }
    } else {
      throw new ApiError(
        'Unable to connect to the warehouse API server. Please check your network connection or verify that the API is running.',
        'network_error',
        0
      );
    }
  }

  // Handle successful response
  if (response.ok) {
    if (response.status === 204) {
      return {} as T;
    }
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return (await response.json()) as T;
    }
    return (await response.text()) as unknown as T;
  }

  // Parse structured error shape from API
  let parsedError: ApiErrorResponse | null = null;
  try {
    parsedError = (await response.json()) as ApiErrorResponse;
  } catch {
    // Non-JSON error response
  }

  const status = response.status;

  if (status === 401 && !options.skipAuth) {
    notifyUnauthorized();
  }

  if (parsedError && parsedError.error) {
    throw new ApiError(
      parsedError.error.message || `Request failed with status ${status}`,
      parsedError.error.code || 'error',
      status,
      parsedError.error.fields
    );
  }

  let genericMessage = `Request failed with status ${status}`;
  let code = 'error';
  if (status === 401) {
    code = 'unauthorized';
    genericMessage = 'Authentication required or session expired.';
  } else if (status === 403) {
    code = 'forbidden';
    genericMessage = 'You do not have permission to perform this action.';
  } else if (status === 404) {
    code = 'not_found';
    genericMessage = 'The requested resource was not found.';
  } else if (status === 429) {
    code = 'throttled';
    genericMessage = 'Too many requests. Please wait a moment before trying again.';
  } else if (status >= 500) {
    code = 'server_error';
    genericMessage = 'An internal server error occurred. Please try again later.';
  }

  throw new ApiError(genericMessage, code, status);
}

// Typed endpoints
export const authApi = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    return apiRequest<AuthResponse>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
      skipAuth: true,
    });
  },

  logout: async (): Promise<{ message: string }> => {
    return apiRequest<{ message: string }>('/api/auth/logout/', {
      method: 'POST',
    });
  },

  me: async (): Promise<User> => {
    return apiRequest<User>('/api/auth/me/');
  },
};

export const warehouseApi = {
  getMap: async (signal?: AbortSignal): Promise<WarehouseMapResponse> => {
    return apiRequest<WarehouseMapResponse>('/api/map/', { signal });
  },

  getPallet: async (id: number): Promise<PalletDetail> => {
    return apiRequest<PalletDetail>(`/api/pallets/${id}/`);
  },

  loadPallet: async (data: PalletLoadPayload): Promise<PalletDetail> => {
    return apiRequest<PalletDetail>('/api/pallets/load/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  unloadLocation: async (code: string): Promise<PalletDetail> => {
    return apiRequest<PalletDetail>(`/api/locations/${encodeURIComponent(code)}/unload/`, {
      method: 'POST',
    });
  },

  getShuttle: async (): Promise<ShuttleData> => {
    return apiRequest<ShuttleData>('/api/shuttle/');
  },

  getDashboard: async (signal?: AbortSignal): Promise<DashboardData> => {
    return apiRequest<DashboardData>('/api/dashboard/', { signal });
  },
};

export const shuttleApi = {
  getShuttle: async (): Promise<ShuttleData> => {
    return warehouseApi.getShuttle();
  },
};

export const usersApi = {
  getUsers: async (): Promise<User[]> => {
    return apiRequest<User[]>('/api/users/');
  },

  createUser: async (data: UserCreatePayload): Promise<User> => {
    return apiRequest<User>('/api/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateUser: async (id: number, data: UserUpdatePayload): Promise<User> => {
    return apiRequest<User>(`/api/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  setPassword: async (id: number, data: SetPasswordPayload): Promise<{ message: string }> => {
    return apiRequest<{ message: string }>(`/api/users/${id}/set-password/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteUser: async (id: number): Promise<{ message: string }> => {
    return apiRequest<{ message: string }>(`/api/users/${id}/`, {
      method: 'DELETE',
    });
  },
};
