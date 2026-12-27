import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HomeClient, type InitialData } from './HomeClient';
import { categoryService, tagService } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  tagService: {
    getPage: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  categoryService: {
    getAll: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const initialData = {
  categories: [
    { id: 1, name: 'Development', sortOrder: 0, isSystem: false },
    { id: 2, name: 'Design', sortOrder: 1, isSystem: false },
  ],
  tags: {
    items: [
      {
        id: 1,
        title: 'React',
        url: 'https://react.dev',
        description: 'UI library',
        categoryId: 1,
        icon: '⚛️',
      },
    ],
    nextCursor: null,
  },
};

function renderHome(data: InitialData | null = initialData) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <HomeClient initialData={data} />
    </QueryClientProvider>
  );
  return queryClient;
}

describe('HomeClient', () => {
  it('renders SSR initial data without fetching again', () => {
    renderHome();

    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getAllByText('Development').length).toBeGreaterThan(0);
    expect(tagService.getPage).not.toHaveBeenCalled();
  });

  it('fetches a fresh default page after the original query is collected', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getPage)
      .mockResolvedValueOnce({ items: [], nextCursor: null })
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    const client = renderHome();
    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(await screen.findByText('tag.emptyCategory')).toBeInTheDocument();
    client.removeQueries({ queryKey: ['tags', null, ''], exact: true });
    await user.click(screen.getByRole('button', { name: 'category.all' }));
    expect(await screen.findByText('tag.empty')).toBeInTheDocument();
    expect(tagService.getPage).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('React')).not.toBeInTheDocument();
  });

  it('keeps cached lists and retries a failed refresh separately from pagination', async () => {
    const user = userEvent.setup();
    vi.mocked(categoryService.getAll).mockRejectedValueOnce(new Error()).mockResolvedValueOnce([]);
    vi.mocked(tagService.getPage).mockRejectedValueOnce(new Error()).mockResolvedValueOnce({
      items: [], nextCursor: null,
    });
    const client = renderHome({ ...initialData, tags: { ...initialData.tags, nextCursor: 'cursor1' } });
    await act(() => client.invalidateQueries());

    const retry = await screen.findByRole('button', { name: 'common.retryTags' });
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Design' })).toBeInTheDocument();
    expect(screen.queryByText('tag.loadMore')).not.toBeInTheDocument();
    await user.click(retry);
    expect(await screen.findByText('tag.empty')).toBeInTheDocument();
    expect(tagService.getPage).toHaveBeenLastCalledWith(undefined, undefined, undefined, expect.any(AbortSignal));
    await user.click(screen.getByText('common.retryCategories'));
    await waitFor(() => expect(screen.queryByText('Design')).not.toBeInTheDocument());
    expect(screen.queryByText('common.retryCategories')).not.toBeInTheDocument();
  });

  it('keeps earlier cards when the next page fails and retries the same cursor', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getPage).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
      items: [{ id: 2, title: 'Next.js', url: 'https://nextjs.org' }], nextCursor: null,
    });
    renderHome({ ...initialData, tags: { ...initialData.tags, nextCursor: 'cursor1' } });
    await user.click(screen.getByText('tag.loadMore'));
    const retry = await screen.findByText('common.retryTags');
    expect(screen.getByText('React')).toBeInTheDocument();
    await user.click(retry);
    expect(await screen.findByText('Next.js')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByText('tag.loadMore')).not.toBeInTheDocument();
    expect(vi.mocked(tagService.getPage).mock.calls.map((call) => call[2])).toEqual(['cursor1', 'cursor1']);
  });

  it('shows empty state when there are no tags', () => {
    renderHome({ categories: [], tags: { items: [], nextCursor: null } });

    expect(screen.getByText('tag.empty')).toBeInTheDocument();
  });

  it('cancels an unfinished request when switching categories', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getPage).mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce({ items: [], nextCursor: null });
    renderHome();
    await user.click(screen.getByRole('button', { name: 'Development' }));
    const signal = vi.mocked(tagService.getPage).mock.lastCall?.[3];
    expect(signal?.aborted).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(signal?.aborted).toBe(true);
    expect(await screen.findByText('tag.emptyCategory')).toBeInTheDocument();
  });

  it('does not reuse an empty result for the next category while it is loading', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getPage).mockReturnValueOnce(new Promise(() => {}));
    renderHome({ ...initialData, tags: { items: [], nextCursor: null } });
    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(screen.queryByText('tag.emptyCategory')).not.toBeInTheDocument();
    expect(screen.getByRole('main').querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('retries failed lists independently without reporting an empty result', async () => {
    const user = userEvent.setup();
    vi.mocked(categoryService.getAll).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(initialData.categories);
    vi.mocked(tagService.getPage).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(initialData.tags);
    renderHome(null);
    const retry = await screen.findByText('common.retryTags');
    expect(screen.queryByText('tag.empty')).not.toBeInTheDocument();
    await user.click(retry);
    expect(await screen.findByText('React')).toBeInTheDocument();
    await user.click(screen.getByText('common.retryCategories'));
    expect(await screen.findByRole('button', { name: 'Design' })).toBeInTheDocument();
  });

  it('combines the active category and keyword when searching', async () => {
    const user = userEvent.setup();
    const nextTag = {
      id: 2,
      title: 'Next.js',
      url: 'https://nextjs.org',
      description: 'React framework',
      categoryId: 1,
      icon: '▲',
    };
    vi.mocked(tagService.getPage).mockResolvedValue({ items: [nextTag], nextCursor: null });
    renderHome();

    await user.click(screen.getByRole('button', { name: 'Development' }));
    await waitFor(() => {
      expect(tagService.getPage).toHaveBeenCalledWith(1, undefined, undefined, expect.any(AbortSignal));
    });

    const searchInput = screen.getByPlaceholderText('search.placeholder.tags');
    await user.type(searchInput, 'next{enter}');

    await waitFor(() => {
      expect(tagService.getPage).toHaveBeenCalledWith(1, 'next', undefined, expect.any(AbortSignal));
    });
    expect(await screen.findByText('Next.js')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'common.clear' }));
    expect(searchInput).toHaveValue('');
  });
});
