import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { TagModal } from './TagModal';
import { tagService } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  tagService: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const categories = [
  { id: 1, name: 'Development', sortOrder: 0 },
  { id: 2, name: 'Design', sortOrder: 1 },
];

describe('TagModal', () => {
  it('creates a tag with trimmed fields and default category', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(tagService.create).mockResolvedValue({
      id: 10,
      title: 'React',
      url: 'https://react.dev',
    });

    render(
      <TagModal isOpen onClose={onClose} onSuccess={onSuccess} categories={categories} />
    );

    const titleInput = screen.getByPlaceholderText('tag.modal.titlePlaceholder');
    await user.type(titleInput, '  React  ');
    await user.type(screen.getByPlaceholderText('tag.modal.urlPlaceholder'), 'https://react.dev');
    await user.click(screen.getByRole('button', { name: 'tag.modal.submit' }));

    await waitFor(() => {
      expect(tagService.create).toHaveBeenCalledWith({
        title: 'React',
        url: 'https://react.dev',
        description: '',
        categoryId: 1,
        icon: '',
      });
    });
    expect(toast.success).toHaveBeenCalledWith('common.createSuccess');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('lets a new tag be left uncategorized', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    vi.mocked(tagService.create).mockResolvedValue({
      id: 11,
      title: 'Plain link',
      url: 'https://example.com',
    });

    render(
      <TagModal isOpen onClose={onClose} onSuccess={onSuccess} categories={categories} />
    );

    const categorySelect = screen.getByRole('combobox');
    await user.selectOptions(categorySelect, '');
    expect(categorySelect).toHaveValue('');

    await user.type(screen.getByPlaceholderText('tag.modal.titlePlaceholder'), 'Plain link');
    await user.type(screen.getByPlaceholderText('tag.modal.urlPlaceholder'), 'https://example.com');
    await user.click(screen.getByRole('button', { name: 'tag.modal.submit' }));

    await waitFor(() => {
      expect(tagService.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Plain link', categoryId: undefined })
      );
    });
  });

  it('prefills fields and updates an existing tag', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    const existing = {
      id: 5,
      title: 'Old title',
      url: 'https://old.example.com',
      description: 'desc',
      categoryId: 2,
      icon: '🔗',
    };
    vi.mocked(tagService.update).mockResolvedValue(existing);

    render(
      <TagModal
        isOpen
        onClose={onClose}
        onSuccess={onSuccess}
        categories={categories}
        tagToEdit={existing}
      />
    );

    const titleInput = screen.getByPlaceholderText('tag.modal.titlePlaceholder');
    expect(titleInput).toHaveValue('Old title');

    await user.clear(titleInput);
    await user.type(titleInput, 'New title');
    await user.click(screen.getByRole('button', { name: 'tag.modal.submit' }));

    await waitFor(() => {
      expect(tagService.update).toHaveBeenCalledWith(5, {
        title: 'New title',
        url: 'https://old.example.com',
        description: 'desc',
        categoryId: 2,
        icon: '🔗',
      });
    });
    expect(toast.success).toHaveBeenCalledWith('common.saveSuccess');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open and does not report success when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(tagService.create).mockRejectedValue(new Error('URL must start with http:// or https://'));

    render(
      <TagModal isOpen onClose={onClose} onSuccess={onSuccess} categories={categories} />
    );

    await user.type(screen.getByPlaceholderText('tag.modal.titlePlaceholder'), 'Bad');
    await user.type(screen.getByPlaceholderText('tag.modal.urlPlaceholder'), 'https://example.com');
    await user.click(screen.getByRole('button', { name: 'tag.modal.submit' }));

    await waitFor(() => {
      expect(tagService.create).toHaveBeenCalledTimes(1);
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('does not render a dialog when closed', () => {
    render(
      <TagModal isOpen={false} onClose={vi.fn()} onSuccess={vi.fn()} categories={categories} />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
