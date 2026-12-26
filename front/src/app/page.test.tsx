import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { categoryService, tagService } from '@/lib/api';
import Page from './page';

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 1 }, loading: false }),
}));
vi.mock('@/lib/api', () => ({
  categoryService: { getAll: vi.fn() },
  tagService: { getPage: vi.fn() },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

async function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{await Page()}</QueryClientProvider>);
}

describe('dashboard prefetch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('skips server requests without a session cookie', async () => {
    getCookie.mockReturnValue(undefined);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await Page();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('retries just the failed category request and keeps a valid empty tag list', async () => {
    getCookie.mockReturnValue({ value: 'session' });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json({ code: 200, data: { items: [], nextCursor: null } })));
    vi.mocked(categoryService.getAll).mockResolvedValue([{ id: 1, name: 'Tools', sortOrder: 0 }]);
    await renderPage();
    expect(await screen.findByText('Tools')).toBeInTheDocument();
    expect(screen.getByText('tag.empty')).toBeInTheDocument();
    expect(categoryService.getAll).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/api[/]tags[/]page$/), expect.anything());
    expect(tagService.getPage).not.toHaveBeenCalled();
  });

  it('keeps server categories when the tag response is invalid', async () => {
    getCookie.mockReturnValue({ value: 'session' });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ code: 200, data: [{ id: 1, name: 'Tools', sortOrder: 0 }] }))
      .mockResolvedValueOnce(Response.json({ code: 200, data: null })));
    vi.mocked(tagService.getPage).mockResolvedValue({ items: [], nextCursor: null });
    await renderPage();
    expect(await screen.findByText('tag.empty')).toBeInTheDocument();
    expect(screen.getByText('Tools')).toBeInTheDocument();
    expect(tagService.getPage).toHaveBeenCalledTimes(1);
    expect(categoryService.getAll).not.toHaveBeenCalled();
  });
});
