const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

/** Response from `GET /api/system-settings` and `GET /api/maintenance-status` (identical). */
export interface PublicSystemSettings {
  maintenance_mode: boolean;
  withdrawals_enabled: boolean;
  registration_enabled: boolean;
  site_name: string;
  site_description: string;
}

export async function fetchPublicSystemSettings(): Promise<PublicSystemSettings> {
  const response = await fetch(`${API_BASE_URL}/system-settings`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`system-settings: ${response.status}`);
  }
  return response.json();
}
