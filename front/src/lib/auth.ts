const TOKEN_STORAGE_KEY = 'tagnav_session_token';
export const TOKEN_COOKIE = 'tagnav_token';
const AUTH_REQUIRED_EVENT = 'tagnav-auth-required';
const TOKEN_CHANGED_EVENT = 'tagnav-auth-token-changed';
const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const AUTH_EVENTS = {
  required: AUTH_REQUIRED_EVENT,
  tokenChanged: TOKEN_CHANGED_EVENT,
} as const;

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const prefix = `${name}=`;
  const match = document.cookie.split('; ').find((row) => row.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : '';
}

function notifyTokenChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TOKEN_CHANGED_EVENT));
  }
}

export function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(TOKEN_STORAGE_KEY) || readCookie(TOKEN_COOKIE);
}

export function saveAuthToken(token: string) {
  if (typeof window === 'undefined') return;
  const trimmed = token.trim();
  window.localStorage.setItem(TOKEN_STORAGE_KEY, trimmed);
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie =
    `${TOKEN_COOKIE}=${encodeURIComponent(trimmed)}; Path=/; ` +
    `Max-Age=${TOKEN_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  notifyTokenChanged();
}

export function clearAuthToken() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  notifyTokenChanged();
}

export function requestAuth() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
  }
}

export function subscribeAuthToken(callback: () => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  let previous = getAuthToken();
  const handleChange = () => {
    const current = getAuthToken();
    if (previous === current) return;
    previous = current;
    callback();
  };
  window.addEventListener(TOKEN_CHANGED_EVENT, handleChange);
  window.addEventListener('storage', handleChange);
  return () => {
    window.removeEventListener(TOKEN_CHANGED_EVENT, handleChange);
    window.removeEventListener('storage', handleChange);
  };
}
