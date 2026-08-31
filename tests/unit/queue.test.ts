import { describe, it, expect } from 'vitest';
import { Queue } from '../../src/data-structures/Queue';

describe('Queue', () => {
  it('enqueues and dequeues in FIFO order', () => {
    const q = new Queue<number>();
    q.enqueue(1);
    q.enqueue(2);
    q.enqueue(3);
    expect(q.dequeue()).toBe(1);
    expect(q.dequeue()).toBe(2);
    expect(q.dequeue()).toBe(3);
  });

  it('returns undefined when dequeueing empty queue', () => {
    const q = new Queue<number>();
    expect(q.dequeue()).toBeUndefined();
  });

  it('tracks size correctly', () => {
    const q = new Queue<string>();
    expect(q.size()).toBe(0);
    q.enqueue('a');
    q.enqueue('b');
    expect(q.size()).toBe(2);
    q.dequeue();
    expect(q.size()).toBe(1);
  });

  it('isEmpty returns correct value', () => {
    const q = new Queue<number>();
    expect(q.isEmpty()).toBe(true);
    q.enqueue(42);
    expect(q.isEmpty()).toBe(false);
  });

  it('peek returns front without removing', () => {
    const q = new Queue<number>();
    q.enqueue(10);
    q.enqueue(20);
    expect(q.peek()).toBe(10);
    expect(q.size()).toBe(2);
  });
});
