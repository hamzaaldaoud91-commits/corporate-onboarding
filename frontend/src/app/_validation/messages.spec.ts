import ar from '../../../public/i18n/ar.json';
import en from '../../../public/i18n/en.json';
import { V } from './messages';

const lookup = (dictionary: unknown, key: string): unknown =>
  key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dictionary);

describe('field messages', () => {
  it('uses the exact wording of the brief', () => {
    expect(lookup(en, V.companyName)).toBe('Please enter a valid Company Name');
  });

  it('has an English and an Arabic text for every message key', () => {
    for (const key of Object.values(V)) {
      expect(typeof lookup(en, key), key).toBe('string');
      expect(typeof lookup(ar, key), key).toBe('string');
    }
  });

  it('keeps the same keys in both languages', () => {
    const keys = (node: unknown, prefix = ''): string[] =>
      Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
        typeof value === 'object' && value !== null ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`],
      );
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});
