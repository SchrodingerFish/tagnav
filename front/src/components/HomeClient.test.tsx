import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HomeClient } from './HomeClient';
import { tagService } from '@/lib/api';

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

function renderHome(data: typeof initialData = initialData) {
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
      expect(tagService.getAll).toHaveBeenCalledWith(1, undefined);
    });

    const searchInput = screen.getByPlaceholderText('search.placeholder.tags');
    await user.type(searchInput, 'next{enter}');

    await waitFor(() => {
      expect(tagService.getAll).toHaveBeenCalledWith(1, 'next');
    });
    expect(await screen.findByText('Next.js')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'common.clear' }));
    expect(searchInput).toHaveValue('');
  });
});
