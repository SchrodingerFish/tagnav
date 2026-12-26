import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HomeClient } from './HomeClient';
import { categoryService, tagService } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  tagService: {
    getAll: vi.fn(),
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
  tags: [
    {
      id: 1,
      title: 'React',
      url: 'https://react.dev',
      description: 'UI library',
      categoryId: 1,
      icon: '⚛️',
    },
  ],
};

function renderHome(data: typeof initialData | null = initialData) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <HomeClient initialData={data} />
    </QueryClientProvider>
  );
}

describe('HomeClient', () => {
  it('renders SSR initial data without fetching again', () => {
    renderHome();

    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getAllByText('Development').length).toBeGreaterThan(0);
    expect(tagService.getAll).not.toHaveBeenCalled();
  });

  it('shows empty state when there are no tags', () => {
    renderHome({ categories: [], tags: [] });

    expect(screen.getByText('tag.empty')).toBeInTheDocument();
  });

  it('cancels an unfinished request when switching categories', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getAll).mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce([]);
    renderHome();
    await user.click(screen.getByRole('button', { name: 'Development' }));
    const signal = vi.mocked(tagService.getAll).mock.lastCall?.[2];
    expect(signal?.aborted).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(signal?.aborted).toBe(true);
    expect(await screen.findByText('tag.emptyCategory')).toBeInTheDocument();
  });

  it('does not reuse an empty result for the next category while it is loading', async () => {
    const user = userEvent.setup();
    vi.mocked(tagService.getAll).mockReturnValueOnce(new Promise(() => {}));
    renderHome({ ...initialData, tags: [] });
    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(screen.queryByText('tag.emptyCategory')).not.toBeInTheDocument();
    expect(screen.getByRole('main').querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('retries failed lists independently without reporting an empty result', async () => {
    const user = userEvent.setup();
    vi.mocked(categoryService.getAll).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(initialData.categories);
    vi.mocked(tagService.getAll).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(initialData.tags);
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
    vi.mocked(tagService.getAll).mockResolvedValue([nextTag]);
    renderHome();

    await user.click(screen.getByRole('button', { name: 'Development' }));
    await waitFor(() => {
      expect(tagService.getAll).toHaveBeenCalledWith(1, undefined, expect.any(AbortSignal));
    });

    const searchInput = screen.getByPlaceholderText('search.placeholder.tags');
    await user.type(searchInput, 'next{enter}');

    await waitFor(() => {
      expect(tagService.getAll).toHaveBeenCalledWith(1, 'next', expect.any(AbortSignal));
    });
    expect(await screen.findByText('Next.js')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'common.clear' }));
    expect(searchInput).toHaveValue('');
  });
});
