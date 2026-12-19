import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_EVENTS,
  clearAuthToken,
  getAuthToken,
  requestAuth,
  saveAuthToken,
  subscribeAuthToken,
  TOKEN_COOKIE,
} from './auth';

describe('auth token storage', () => {
  afterEach(() => {
    clearAuthToken();
  });

  it('saves, reads and clears the token from storage and cookie', () => {
    saveAuthToken('  secret-token  ');

    expect(getAuthToken()).toBe('secret-token');
    expect(localStorage.getItem('tagnav_session_token')).toBe('secret-token');
    expect(document.cookie).toContain(`${TOKEN_COOKIE}=secret-token`);

    clearAuthToken();
    expect(getAuthToken()).toBe('');
    expect(document.cookie).not.toContain(`${TOKEN_COOKIE}=secret-token`);
  });

  it('notifies subscribers when the token changes', () => {
    const callback = vi.fn();
    const unsubscribe = subscribeAuthToken(callback);

    saveAuthToken('token-a');
    clearAuthToken();
    unsubscribe();
    saveAuthToken('token-b');

    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('dispatches auth required event', () => {
    const listener = vi.fn();
    window.addEventListener(AUTH_EVENTS.required, listener);

    requestAuth();

    window.removeEventListener(AUTH_EVENTS.required, listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
