interface HashNode<T> {
  key: string;
  value: T;
  next: HashNode<T> | null;
}

export class HashTable<T> {
  private buckets: Array<HashNode<T> | null>;
  private size: number;
  private capacity: number;

  constructor(initialCapacity = 128) {
    this.capacity = initialCapacity;
    this.buckets = new Array(this.capacity).fill(null);
    this.size = 0;
  }

  // FNV-1a variant for string hashing
  hash(key: string): number {
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++) {
      hash ^= key.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return Math.abs(hash) % this.capacity;
  }

  private resize() {
    const oldBuckets = this.buckets;
    this.capacity *= 2;
    this.buckets = new Array(this.capacity).fill(null);
    this.size = 0;

    for (const head of oldBuckets) {
      let current = head;
      while (current !== null) {
        this.set(current.key, current.value);
        current = current.next;
      }
    }
  }

  set(key: string, value: T): void {
    if (this.size / this.capacity > 0.75) {
      this.resize();
    }

    const index = this.hash(key);
    let current = this.buckets[index];

    // Check if key exists, update value
    while (current !== null) {
      if (current.key === key) {
        current.value = value;
        return;
      }
      current = current.next;
    }

    // Insert new node at head
    const newNode: HashNode<T> = { key, value, next: this.buckets[index] };
    this.buckets[index] = newNode;
    this.size++;
  }

  get(key: string): T | undefined {
    const index = this.hash(key);
    let current = this.buckets[index];

    while (current !== null) {
      if (current.key === key) {
        return current.value;
      }
      current = current.next;
    }

    return undefined;
  }

  delete(key: string): boolean {
    const index = this.hash(key);
    let current = this.buckets[index];
    let prev: HashNode<T> | null = null;

    while (current !== null) {
      if (current.key === key) {
        if (prev === null) {
          this.buckets[index] = current.next;
        } else {
          prev.next = current.next;
        }
        this.size--;
        return true;
      }
      prev = current;
      current = current.next;
    }

    return false;
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  entries(): [string, T][] {
    const result: [string, T][] = [];
    for (const head of this.buckets) {
      let current = head;
      while (current !== null) {
        result.push([current.key, current.value]);
        current = current.next;
      }
    }
    return result;
  }

  getSize(): number {
    return this.size;
  }
}
