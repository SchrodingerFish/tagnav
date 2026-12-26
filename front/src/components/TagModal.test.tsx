import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  it('keeps the assigned category when options have not loaded yet', async () => {
    const user = userEvent.setup();
    const tag = { id: 9, title: 'Draft', url: 'https://example.com', categoryId: 2 };
    vi.mocked(tagService.update).mockResolvedValueOnce(tag);
    const props = { isOpen: true, onClose: vi.fn(), onSuccess: vi.fn(), tagToEdit: tag };
    const { rerender } = render(<TagModal {...props} categories={[]} />);
    expect(screen.getByRole('combobox')).toHaveValue('2');
    rerender(<TagModal {...props} categories={categories} />);
    expect(screen.getByRole('combobox')).toHaveValue('2');
    await user.click(screen.getByRole('button', { name: 'tag.modal.submit' }));
    expect(tagService.update).toHaveBeenCalledWith(9, expect.objectContaining({ categoryId: 2 }));
  });

  it('preserves a draft during a category refresh but resets it on reopening', async () => {
    const user = userEvent.setup();
    const props = { categories, onClose: vi.fn(), onSuccess: vi.fn() };
    const { rerender } = render(<TagModal {...props} isOpen />);
    const title = () => screen.getByLabelText('tag.modal.titleLabel');
    await user.type(title(), 'Draft');
    await user.selectOptions(screen.getByRole('combobox'), '2');
    rerender(<TagModal {...props} isOpen categories={[...categories]} />);
    expect(title()).toHaveValue('Draft');
    expect(screen.getByRole('combobox')).toHaveValue('2');
    rerender(<TagModal {...props} isOpen={false} />);
    rerender(<TagModal {...props} isOpen />);
    expect(title()).toHaveValue('');
    expect(screen.getByRole('combobox')).toHaveValue('1');
  });

  it('switches from editing to a fresh draft even during the exit animation', () => {
    const tag = { id: 9, title: 'Draft', url: 'https://example.com', categoryId: 2, description: 'Old' };
    const props = { categories, onClose: vi.fn(), onSuccess: vi.fn() };
    const { rerender } = render(<TagModal {...props} isOpen tagToEdit={tag} />);
    rerender(<TagModal {...props} isOpen={false} />);
    rerender(<TagModal {...props} isOpen />);
    expect(screen.getByLabelText('tag.modal.titleLabel')).toHaveValue('');
    expect(screen.getByLabelText('tag.modal.descLabel')).toHaveValue('');
    expect(screen.getByRole('combobox')).toHaveValue('1');
  });

  it('blocks duplicate submissions and dismissal until the update finishes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    const tag = { id: 1, title: 'Tools', url: 'https://example.org' };
    let finish!: () => void;
    vi.mocked(tagService.update).mockReturnValueOnce(new Promise((resolve) => {
      finish = () => resolve(tag);
    }));
    render(
      <TagModal isOpen onClose={onClose} onSuccess={onSuccess} categories={categories} tagToEdit={tag} />
    );
    const dialog = screen.getByRole('dialog', { name: 'tag.edit' });
    const submit = screen.getByRole('button', { name: 'tag.modal.submit' });
    await user.click(submit);
    expect(dialog).toHaveAttribute('aria-busy', 'true');
    expect(dialog).toHaveFocus();
    for (const field of ['title', 'url', 'category', 'icon', 'desc']) {
      expect(screen.getByLabelText('tag.modal.' + field + 'Label')).toBeDisabled();
    }
    fireEvent.submit(submit.closest('form')!);
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'common.close' }));
    await user.click(dialog.parentElement!);
    expect(tagService.update).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();

    finish();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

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
