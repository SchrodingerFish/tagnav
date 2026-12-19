import { describe, expect, it, vi } from 'vitest';
import {
  AUTH_EVENTS,
  clearApiToken,
  getApiToken,
  openTokenDialog,
  requestAuth,
  saveApiToken,
  TOKEN_COOKIE,
} from './auth';

describe('auth token storage', () => {
  it('saves, reads and clears the token from storage and cookie', () => {
    saveApiToken('  secret-token  ');

    expect(getApiToken()).toBe('secret-token');
    expect(localStorage.getItem('tagnav_api_token')).toBe('secret-token');
    expect(document.cookie).toContain(`${TOKEN_COOKIE}=secret-token`);

    clearApiToken();
    expect(getApiToken()).toBe('');
    expect(document.cookie).not.toContain(`${TOKEN_COOKIE}=secret-token`);
  });

  it('dispatches auth events', () => {
    const required = vi.fn();
    const open = vi.fn();
    window.addEventListener(AUTH_EVENTS.required, required);
    window.addEventListener(AUTH_EVENTS.openDialog, open);

    requestAuth();
    openTokenDialog();

    window.removeEventListener(AUTH_EVENTS.required, required);
    window.removeEventListener(AUTH_EVENTS.openDialog, open);
    expect(required).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
