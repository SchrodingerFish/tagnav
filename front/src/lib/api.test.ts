import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { adminService, api, authService, categoryService, tagService } from './api';
import { clearAuthToken, getAuthToken, saveAuthToken } from './auth';

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

function mockAdapter(responseData: unknown, status = 200) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    data: responseData,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config,
  }) as unknown as AxiosResponse);
  api.defaults.adapter = adapter;
  return adapter;
}

describe('api services', () => {
  afterEach(() => {
    clearAuthToken();
  });

  it('passes the user cursor, exact name and cancellation signal to the paged endpoint', async () => {
    const signal = new AbortController().signal;
    const page = { items: [], nextCursor: null };
    const adapter = mockAdapter({ code: 200, data: page });
    expect(await adminService.getUsersPage('20', 'Alice', signal)).toEqual(page);
    const config = adapter.mock.calls[0][0];
    expect(config.url).toBe('/admin/users/page');
    expect(config.params).toEqual({ cursor: '20', username: 'Alice' });
    expect(config.signal).toBe(signal);
  });

  it('propagates cancellation without showing an error toast', async () => {
    const controller = new AbortController();
    controller.abort();
    const adapter = mockAdapter([]);
    await expect(tagService.getPage(1, undefined, undefined, controller.signal)).rejects.toMatchObject({
      code: 'ERR_CANCELED',
    });
    expect(adapter).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it.each(['login', 'register'] as const)('preserves the session on a business 401 from %s', async (action) => {
    saveAuthToken('existing-session');
    mockAdapter({ code: 401, message: 'Denied', data: null });
    await expect(authService[action]({ username: 'alice', password: 'bad' })).rejects.toThrow('Denied');
    expect(getAuthToken()).toBe('existing-session');
    expect(toast.error).toHaveBeenCalledWith('Denied', { id: 'Denied' });
  });

  it('attaches the stored bearer token to requests', async () => {
    saveAuthToken('secret-token');
    const adapter = mockAdapter({ code: 200, message: 'Success', data: [] });

    await tagService.getPage();

    const config = adapter.mock.calls[0][0];
    expect(config.headers.Authorization).toBe('Bearer secret-token');
  });

  it.each(['success', 'business 401', 'HTTP 401'])('ignores an old session response (%s)', async (kind) => {
    saveAuthToken('old');
    api.defaults.adapter = async (config) => {
      saveAuthToken('new');
      const response = {
        data: { code: kind === 'success' ? 200 : 401, data: [] },
        status: kind === 'HTTP 401' ? 401 : 200,
        statusText: kind,
        headers: {},
        config,
      };
      if (kind === 'HTTP 401') throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, response);
      return response;
    };
    await expect(tagService.getPage()).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    expect(getAuthToken()).toBe('new');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('clears the token and requests auth without a toast on 401', async () => {
    saveAuthToken('stale-token');
    const listener = vi.fn();
    window.addEventListener('tagnav-auth-required', listener);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
        data: { code: 401, message: 'Unauthorized', data: null },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as unknown as AxiosResponse);
    };

    await expect(tagService.getPage()).rejects.toThrow('Unauthorized');

    window.removeEventListener('tagnav-auth-required', listener);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
    expect(getAuthToken()).toBe('');
  });

  it('does not clear session and toasts when login fails with 401', async () => {
    saveAuthToken('existing-session');
    const listener = vi.fn();
    window.addEventListener('tagnav-auth-required', listener);
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
        data: { code: 401, message: 'Invalid username or password', data: null },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as unknown as AxiosResponse);
    };

    await expect(authService.login({ username: 'alice', password: 'bad' })).rejects.toThrow(
      'Invalid username or password'
    );

    window.removeEventListener('tagnav-auth-required', listener);
    expect(listener).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Invalid username or password', { id: 'Invalid username or password' });
    expect(getAuthToken()).toBe('existing-session');
  });

  it('unwraps data when business code is 200', async () => {
    const tags = { items: [{ id: 1, title: 'React', url: 'https://react.dev' }], nextCursor: null };
    const adapter = mockAdapter({ code: 200, message: 'Success', data: tags });

    const result = await tagService.getPage(2, 'react', '2026-01-01T00:00|2');

    expect(result).toEqual(tags);
    const config = adapter.mock.calls[0][0];
    expect(config.method).toBe('get');
    expect(config.url).toBe('/tags/page');
    expect(config.params).toEqual({ categoryId: 2, keyword: 'react', cursor: '2026-01-01T00:00|2' });
  });

  it('omits query string when no filters are passed', async () => {
    const adapter = mockAdapter({ code: 200, message: 'Success', data: [] });

    await tagService.getPage();

    expect(adapter.mock.calls[0][0].url).toBe('/tags/page');
  });

  it('rejects and toasts when business code is not 200', async () => {
    mockAdapter({ code: 400, message: 'Category already exists', data: null });

    await expect(categoryService.create({ name: 'Tools', sortOrder: 0 })).rejects.toThrow(
      'Category already exists'
    );
    expect(toast.error).toHaveBeenCalledWith('Category already exists', { id: 'Category already exists' });
  });

  it('uses backend message for HTTP errors', async () => {
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Request failed with status code 404', 'ERR_BAD_REQUEST', config, null, {
        data: { code: 404, message: 'Tag not found', data: null },
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config,
      } as unknown as AxiosResponse);
    };

    await expect(tagService.delete(42)).rejects.toThrow('Tag not found');
    expect(toast.error).toHaveBeenCalledWith('Tag not found', { id: 'Tag not found' });
  });

  it('shows a timeout message when the request aborts', async () => {
    api.defaults.adapter = async (config) => {
      throw new AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED', config);
    };

    await expect(tagService.getPage()).rejects.toThrow('Request timed out');
    expect(toast.error).toHaveBeenCalledWith('Request timed out', { id: 'Request timed out' });
  });
});
