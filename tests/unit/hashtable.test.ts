import { describe, it, expect } from 'vitest';
import { HashTable } from '../../src/data-structures/HashTable';

describe('HashTable', () => {
  it('sets and gets values', () => {
    const ht = new HashTable<number>();
    ht.set('a', 1);
    ht.set('b', 2);
    expect(ht.get('a')).toBe(1);
    expect(ht.get('b')).toBe(2);
  });

  it('overwrites existing key', () => {
    const ht = new HashTable<string>();
    ht.set('k', 'old');
    ht.set('k', 'new');
    expect(ht.get('k')).toBe('new');
  });

  it('returns undefined for missing key', () => {
    const ht = new HashTable<number>();
    expect(ht.get('nope')).toBeUndefined();
  });

  it('deletes keys', () => {
    const ht = new HashTable<number>();
    ht.set('x', 42);
    ht.delete('x');
    expect(ht.get('x')).toBeUndefined();
  });

  it('handles many entries (collision stress)', () => {
    const ht = new HashTable<number>(4); // small capacity to force collisions
    for (let i = 0; i < 100; i++) ht.set(`key-${i}`, i);
    for (let i = 0; i < 100; i++) expect(ht.get(`key-${i}`)).toBe(i);
  });
});
