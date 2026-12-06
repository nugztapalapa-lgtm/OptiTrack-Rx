import type {
  AccountStatus,
  AuthSession,
  OrderFormState,
  RegistrationFormInput,
  StaffAccount,
  UserRole,
} from '../types/order';
import { canAccountSignIn, normalizeUsername } from '../utils/auth';
import { isValidAppsScriptUrl } from '../utils/optical';

// Configure your deployed Google Apps Script Web App URL here:
export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxqfib1V9-js15aTRZG_GGJrzk8Uxqb6McndNl7DrXgb2m7Pt6FRg_zL2T-3p8Gle3EVg/exec';

const SESSION_STORAGE_KEY = 'optitrack_rx_session_v1';
const CUSTOM_URL_STORAGE_KEY = 'optitrack_rx_script_url_v1';

interface PreviewAccountRecord extends StaffAccount {
  password: string;
}

// In-memory store used ONLY in Local Preview Mode (when no Apps Script URL is configured)
const previewAccountsStore: PreviewAccountRecord[] = [];

export interface LoginResponse {
  ok: boolean;
  token?: string;
  username?: string;
  role?: UserRole;
  expiresAt?: string;
  code?: string;
  error?: string;
}

export interface RegisterResponse {
  ok: boolean;
  username?: string;
  status?: AccountStatus;
  message?: string;
  error?: string;
}

export interface ListUsersResponse {
  ok: boolean;
  users?: StaffAccount[];
  code?: string;
  error?: string;
}

export interface UpdateUserStatusResponse {
  ok: boolean;
  user?: StaffAccount;
  code?: string;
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
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed?.token || !parsed?.expiresAt || !parsed?.username) return null;
    if (Date.now() > Date.parse(parsed.expiresAt)) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      token: parsed.token,
      username: parsed.username,
      role: parsed.role === 'admin' ? 'admin' : 'staff',
      expiresAt: parsed.expiresAt,
      mode: parsed.mode === 'preview' ? 'preview' : 'apps-script',
    };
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

async function postToAppsScript<T>(
  url: string,
  body: Record<string, unknown>,
): Promise<T> {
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

function toPublicAccount(record: PreviewAccountRecord): StaffAccount {
  const { password: _password, ...publicFields } = record;
  return { ...publicFields };
}

export async function loginWithAppsScript(
  username: string,
  password: string,
): Promise<AuthSession> {
  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    // Allow testing locally registered preview accounts when Apps Script is not configured
    const normalized = normalizeUsername(username);
    const localMatch = previewAccountsStore.find(
      (acc) => normalizeUsername(acc.username) === normalized,
    );
    if (localMatch && localMatch.password === password) {
      const gate = canAccountSignIn(localMatch.status);
      if (!gate.allowed) {
        throw new Error(gate.reason || 'Account is not active.');
      }
      const session: AuthSession = {
        token: `preview-staff-${Date.now()}`,
        username: localMatch.username,
        role: 'staff',
        expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        mode: 'preview',
      };
      saveSession(session);
      return session;
    }

    throw new Error(
      'Google Apps Script Web App URL is not configured. Open "Apps Script Setup" to connect your Google Sheet, or use Preview Mode below.',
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
    role: result.role === 'admin' ? 'admin' : 'staff',
    expiresAt:
      result.expiresAt || new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    mode: 'apps-script',
  };
  saveSession(session);
  return session;
}

export async function registerWithAppsScript(
  input: RegistrationFormInput,
): Promise<RegisterResponse> {
  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const normalized = normalizeUsername(input.username);
    if (
      normalized === 'admin' ||
      previewAccountsStore.some(
        (acc) => normalizeUsername(acc.username) === normalized,
      )
    ) {
      throw new Error(
        'This username is already registered in Local Preview. Choose another username.',
      );
    }

    previewAccountsStore.unshift({
      registeredAt: new Date().toISOString(),
      fullName: input.fullName.trim(),
      username: input.username.trim(),
      email: input.email.trim(),
      role: 'staff',
      status: 'Pending',
      reviewedBy: '',
      reviewedAt: '',
      password: input.password,
    });

    return {
      ok: true,
      username: input.username.trim(),
      status: 'Pending',
      message:
        'Registration submitted (Local Preview). Sign in via Preview Mode as Admin to approve and activate this account.',
    };
  }

  const result = await postToAppsScript<RegisterResponse>(url, {
    action: 'register',
    fullName: input.fullName.trim(),
    username: input.username.trim(),
    email: input.email.trim(),
    password: input.password,
  });

  if (!result.ok) {
    throw new Error(result.error || 'Unable to submit registration.');
  }

  return result;
}

export async function fetchStaffAccounts(
  session: AuthSession,
): Promise<StaffAccount[]> {
  if (session.mode === 'preview') {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return previewAccountsStore.map(toPublicAccount);
  }

  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    throw new Error('Google Apps Script Web App URL is not configured.');
  }

  const result = await postToAppsScript<ListUsersResponse>(url, {
    action: 'listUsers',
    token: session.token,
  });

  if (!result.ok) {
    const err = new Error(result.error || 'Unable to load staff accounts.');
    if (result.code) {
      (err as Error & { code?: string }).code = result.code;
    }
    throw err;
  }

  return result.users || [];
}

export async function updateStaffAccountStatus(
  session: AuthSession,
  username: string,
  status: AccountStatus,
): Promise<StaffAccount> {
  if (session.mode === 'preview') {
    await new Promise((resolve) => setTimeout(resolve, 180));
    const normalized = normalizeUsername(username);
    const target = previewAccountsStore.find(
      (acc) => normalizeUsername(acc.username) === normalized,
    );
    if (!target) {
      throw new Error('Staff account not found.');
    }
    target.status = status;
    target.reviewedBy = session.username;
    target.reviewedAt = new Date().toISOString();
    return toPublicAccount(target);
  }

  const url = getEffectiveAppsScriptUrl();
  if (!isValidAppsScriptUrl(url)) {
    throw new Error('Google Apps Script Web App URL is not configured.');
  }

  const result = await postToAppsScript<UpdateUserStatusResponse>(url, {
    action: 'updateUserStatus',
    token: session.token,
    username,
    status,
  });

  if (!result.ok || !result.user) {
    const err = new Error(result.error || 'Unable to update account status.');
    if (result.code) {
      (err as Error & { code?: string }).code = result.code;
    }
    throw err;
  }

  return result.user;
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
    const err = new Error(
      result.error || 'Failed to save order to Google Sheets.',
    );
    if (result.code === 'UNAUTHORIZED') {
      (err as Error & { code?: string }).code = 'UNAUTHORIZED';
    }
    throw err;
  }

  return result;
}
