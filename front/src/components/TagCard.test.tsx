import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    render(<TagCard {...baseProps} />);
    const link = screen.getByRole('link', { name: 'React' });
    expect(link).toHaveAttribute('href', baseProps.tag.url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).not.toContainElement(screen.getByRole('button'));
  });

  it('ignores non-http urls', () => {
    render(
      <TagCard {...baseProps} tag={{ ...baseProps.tag, url: 'javascript:alert(1)' }} />
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.more' })).toBeEnabled();
  });

  it('supports keyboard navigation, wraparound, Escape and tabbing out', async () => {
    const user = userEvent.setup();
    render(<><TagCard {...baseProps} /><button>Next</button></>);
    const trigger = screen.getByRole('button', { name: 'common.more' });
    trigger.focus();
    await user.keyboard('{ArrowUp}');
    const edit = screen.getByRole('menuitem', { name: 'common.edit' });
    const remove = screen.getByRole('menuitem', { name: 'common.delete' });
    expect(remove).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(edit).toHaveFocus();
    await user.keyboard('{End}');
    expect(remove).toHaveFocus();
    await user.keyboard('{Home}');
    expect(edit).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'common.edit' })).toHaveFocus();
    await user.tab();
    expect(screen.getByText('Next')).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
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
