import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { CategoryModal } from './CategoryModal';
import { categoryService } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  categoryService: {
    create: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('CategoryModal', () => {
  it('creates a category with trimmed name and sort order', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(categoryService.create).mockResolvedValue({
      id: 3,
      name: 'Tools',
      sortOrder: 2,
    });

    render(<CategoryModal isOpen onClose={onClose} onSuccess={onSuccess} />);

    expect(screen.getByPlaceholderText('category.modal.namePlaceholder')).toHaveFocus();
    await user.type(screen.getByPlaceholderText('category.modal.namePlaceholder'), '  Tools  ');
    const sortInput = screen.getByPlaceholderText('category.modal.sortPlaceholder');
    await user.clear(sortInput);
    await user.type(sortInput, '2');
    await user.click(screen.getByRole('button', { name: 'category.modal.submit' }));

    await waitFor(() => {
      expect(categoryService.create).toHaveBeenCalledWith({ name: 'Tools', sortOrder: 2 });
    });
    expect(toast.success).toHaveBeenCalledWith('common.createSuccess');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the dialog open when creation fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    vi.mocked(categoryService.create).mockRejectedValue(new Error('Category already exists'));

    render(<CategoryModal isOpen onClose={onClose} onSuccess={onSuccess} />);

    await user.type(screen.getByPlaceholderText('category.modal.namePlaceholder'), 'Tools');
    await user.click(screen.getByRole('button', { name: 'category.modal.submit' }));

    await waitFor(() => {
      expect(categoryService.create).toHaveBeenCalledTimes(1);
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
