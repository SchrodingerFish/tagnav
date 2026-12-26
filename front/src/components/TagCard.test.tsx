import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TagCard } from './TagCard';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const baseProps = {
  tag: {
    id: 1,
    title: 'React',
    description: 'UI library',
    url: 'https://react.dev',
    icon: '⚛️',
  },
  category: 'Development',
  onDelete: vi.fn(),
  onEdit: vi.fn(),
};

describe('TagCard', () => {
  it('opens the url in a new tab without opener access', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<TagCard {...baseProps} />);

    fireEvent.click(screen.getByRole('link', { name: 'React' }));

    expect(openSpy).toHaveBeenCalledWith('https://react.dev', '_blank', 'noopener,noreferrer');
  });

  it('ignores non-http urls', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(
      <TagCard {...baseProps} tag={{ ...baseProps.tag, url: 'javascript:alert(1)' }} />
    );

    fireEvent.click(screen.getByRole('link', { name: 'React' }));

    expect(openSpy).not.toHaveBeenCalled();
  });

  it('opens the menu without navigating and triggers edit', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const onEdit = vi.fn();
    render(<TagCard {...baseProps} onEdit={onEdit} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'common.edit' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'common.more' })).toHaveFocus();
    expect(onEdit).toHaveBeenCalledWith(baseProps.tag);
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('triggers delete from the menu', () => {
    const onDelete = vi.fn();
    render(<TagCard {...baseProps} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'common.delete' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
