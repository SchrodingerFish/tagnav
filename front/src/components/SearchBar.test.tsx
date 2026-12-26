import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchBar } from './SearchBar';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('SearchBar', () => {
  it('keeps draft text local until submitted and restores focus after clearing', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const input = screen.getByRole('textbox', { name: 'search.placeholder.tags' });
    await user.type(input, 'next  ');
    expect(onSearch).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onSearch).toHaveBeenCalledWith('next');
    await user.click(screen.getByRole('button', { name: 'common.clear' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(onSearch).toHaveBeenLastCalledWith('');
  });

  it('ignores Enter while confirming composition, then accepts the next Enter', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '中文' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(onSearch).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('中文');
  });

  it('keeps the local filter and draft when clearing or submitting an empty web query', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const input = screen.getByRole('textbox');
    const engine = screen.getByRole('combobox');
    await user.type(input, 'docs{Enter} draft');
    await user.selectOptions(engine, 'google');
    expect(input).toHaveValue('');
    await user.type(input, 'web');
    await user.selectOptions(engine, 'baidu');
    expect(input).toHaveValue('web');
    await user.click(screen.getByRole('button', { name: 'common.clear' }));
    await user.keyboard('{Enter}');
    await user.selectOptions(engine, 'tags');
    expect(input).toHaveValue('docs draft');
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('docs');
    expect(open).not.toHaveBeenCalled();
  });

  it.each([
    ['google', 'https://www.google.com/search?q='],
    ['baidu', 'https://www.baidu.com/s?wd='],
    ['duckduckgo', 'https://duckduckgo.com/?q='],
  ])('encodes external searches for %s without changing the tag filter', async (engine, url) => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'search.engine' }), engine);
    await user.type(screen.getByRole('textbox'), 'a & b');
    await user.click(screen.getByRole('button', { name: 'search.button' }));
    expect(open).toHaveBeenCalledWith(url + 'a%20%26%20b', '_blank', 'noopener,noreferrer');
    expect(onSearch).not.toHaveBeenCalled();
  });
});
