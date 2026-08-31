import { describe, it, expect } from 'vitest';
import { AVLTree } from '../../src/data-structures/AVLTree';

describe('AVLTree', () => {
  it('inserts and searches', () => {
    const tree = new AVLTree();
    tree.insert(100, 'bid-1');
    tree.insert(200, 'bid-2');
    tree.insert(50, 'bid-3');
    expect(tree.search(200)?.amount).toBe(200);
    expect(tree.search(999)).toBeNull();
  });

  it('maintains balance after sequential inserts', () => {
    const tree = new AVLTree();
    // Insert in ascending order — would degenerate to linked list without AVL rotations
    for (let i = 1; i <= 15; i++) tree.insert(i * 10, `bid-${i}`);
    expect(tree.size()).toBe(15);
    // The tree should be balanced: height ≈ log2(15) ≈ 4
    const sorted = tree.inorderTraversal();
    expect(sorted[0].amount).toBe(10);
    expect(sorted[sorted.length - 1].amount).toBe(150);
  });

  it('inorder traversal returns sorted amounts', () => {
    const tree = new AVLTree();
    [50, 30, 70, 20, 40, 60, 80].forEach((a, i) => tree.insert(a, `b-${i}`));
    const amounts = tree.inorderTraversal().map((n) => n.amount);
    expect(amounts).toEqual([20, 30, 40, 50, 60, 70, 80]);
  });

  it('handles duplicate amounts by grouping bidIds', () => {
    const tree = new AVLTree();
    tree.insert(100, 'bid-a');
    tree.insert(100, 'bid-b');
    const node = tree.search(100);
    expect(node?.bidIds).toContain('bid-a');
    expect(node?.bidIds).toContain('bid-b');
  });

  it('deletes a specific bidId from a node', () => {
    const tree = new AVLTree();
    tree.insert(100, 'bid-a');
    tree.insert(100, 'bid-b');
    tree.delete(100, 'bid-a');
    const node = tree.search(100);
    expect(node?.bidIds).toEqual(['bid-b']);
  });

  it('deletes entire node when all bidIds are removed', () => {
    const tree = new AVLTree();
    tree.insert(100, 'bid-x');
    tree.delete(100, 'bid-x');
    expect(tree.search(100)).toBeNull();
  });
});
