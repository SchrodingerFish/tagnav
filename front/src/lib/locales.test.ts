import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';
import zh from '../locales/zh.json';

type LocaleTree = { [key: string]: string | LocaleTree };

function flattenKeys(tree: LocaleTree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flattenKeys(value, path);
  });
}

function collectEmptyValues(tree: LocaleTree): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    if (typeof value === 'string') {
      return value.trim() === '' ? [key] : [];
    }
    return collectEmptyValues(value);
  });
}

describe('locales', () => {
  const zhKeys = flattenKeys(zh as LocaleTree).sort();

  it.each([
    ['en', en],
    ['ja', ja],
    ['ko', ko],
  ])('%s has the same keys as zh', (_name, locale) => {
    expect(flattenKeys(locale as LocaleTree).sort()).toEqual(zhKeys);
  });

  it.each([
    ['zh', zh],
    ['en', en],
    ['ja', ja],
    ['ko', ko],
  ])('%s has no empty translations', (_name, locale) => {
    expect(collectEmptyValues(locale as LocaleTree)).toEqual([]);
  });
});
