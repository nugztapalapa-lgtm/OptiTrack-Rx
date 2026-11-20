import type { AuthSession, OrderFormState } from '../types/order';
import { isValidAppsScriptUrl } from '../utils/optical';

// Configure your deployed Google Apps Script Web App URL here:
export const APPS_SCRIPT_URL = 'YOUR_WEB_APP_URL_HERE';

const SESSION_STORAGE_KEY = 'optitrack_rx_session_v1';
const CUSTOM_URL_STORAGE_KEY = 'optitrack_rx_script_url_v1';

export interface LoginResponse {
  ok: boolean;
  token?: string;
  username?: string;
  expiresAt?: string;
  error?: string;
}

export interface SubmitOrderResponse {
  ok: boolean;
  orderId?: string;
  rowNumber?: number;
  timestamp?: string;
  code?: string;
  error?: string;
}

export function getEffectiveAppsScriptUrl(): string {
  try {
    const saved = window.localStorage.getItem(CUSTOM_URL_STORAGE_KEY);
    if (saved && isValidAppsScriptUrl(saved)) {
      return saved.trim();
    }
  } catch {
    // Ignore storage access errors
  }
  return APPS_SCRIPT_URL;
}

export function setCustomAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (!trimmed) {
      window.localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CUSTOM_URL_STORAGE_KEY, trimmed);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.expiresAt) return null;
    if (Date.now() > Date.parse(parsed.expiresAt)) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage access errors
  }
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

async function postToAppsScript<T>(url: string, body: Record<string, unknown>): Promise<T> {
  // Use text/plain;charset=utf-8 to avoid CORS preflight (OPTIONS) rejected by Google Apps Script
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(body),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Apps Script returned HTTP ${response.status}.`);
  }

  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      'Received a non-JSON response from Apps Script. Verify the Web App is deployed with access set to "Anyone".',
    );
  }
}

export async function loginWithAppsScript(
  username: string,
  password: string,
): Promise<AuthSession> {
  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    throw new Error(
      'Google Apps Script Web App URL is not configured. Open "Apps Script Setup" to configure your Web App URL.',
    );
  }

  const result = await postToAppsScript<LoginResponse>(url, {
    action: 'login',
    username: username.trim(),
    password,
  });

  if (!result.ok || !result.token) {
    throw new Error(result.error || 'Authentication failed.');
  }

  const session: AuthSession = {
    token: result.token,
    username: result.username || username.trim(),
    expiresAt: result.expiresAt || new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    mode: 'apps-script',
  };
  saveSession(session);
  return session;
}

export async function submitOrderToAppsScript(
  session: AuthSession,
  order: OrderFormState,
): Promise<SubmitOrderResponse> {
  if (session.mode === 'preview') {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return {
      ok: true,
      orderId: order.orderId,
      rowNumber: Math.floor(Math.random() * 90) + 2,
      timestamp: new Date().toISOString(),
    };
  }

  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    throw new Error('Google Apps Script Web App URL is not configured.');
  }

  const result = await postToAppsScript<SubmitOrderResponse>(url, {
    action: 'submitOrder',
    token: session.token,
    order,
  });

  if (!result.ok) {
    const err = new Error(result.error || 'Failed to save order to Google Sheets.');
    if (result.code === 'UNAUTHORIZED') {
      (err as Error & { code?: string }).code = 'UNAUTHORIZED';
    }
    throw err;
  }

  return result;
}
