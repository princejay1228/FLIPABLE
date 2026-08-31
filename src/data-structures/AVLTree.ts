export interface AVLNode {
  amount: number;
  bidIds: string[]; // Handle duplicate amounts
  left: AVLNode | null;
  right: AVLNode | null;
  height: number;
}

export class AVLTree {
  private root: AVLNode | null = null;
  private _size: number = 0;

  getHeight(node: AVLNode | null): number {
    return node ? node.height : 0;
  }

  private getBalance(node: AVLNode | null): number {
    return node ? this.getHeight(node.left) - this.getHeight(node.right) : 0;
  }

  private updateHeight(node: AVLNode): void {
    node.height = Math.max(this.getHeight(node.left), this.getHeight(node.right)) + 1;
  }

  rotateRight(y: AVLNode): AVLNode {
    const x = y.left!;
    const T2 = x.right;

    x.right = y;
    y.left = T2;

    this.updateHeight(y);
    this.updateHeight(x);

    return x;
  }

  rotateLeft(x: AVLNode): AVLNode {
    const y = x.right!;
    const T2 = y.left;

    y.left = x;
    x.right = T2;

    this.updateHeight(x);
    this.updateHeight(y);

    return y;
  }

  insert(amount: number, bidId: string): void {
    this.root = this._insert(this.root, amount, bidId);
    this._size++;
  }

  private _insert(node: AVLNode | null, amount: number, bidId: string): AVLNode {
    if (!node) {
      return { amount, bidIds: [bidId], left: null, right: null, height: 1 };
    }

    if (amount < node.amount) {
      node.left = this._insert(node.left, amount, bidId);
    } else if (amount > node.amount) {
      node.right = this._insert(node.right, amount, bidId);
    } else {
      // Duplicate amount, just add to the array
      if (!node.bidIds.includes(bidId)) {
        node.bidIds.push(bidId);
      } else {
        this._size--; // Was duplicate, adjust size
      }
      return node;
    }

    this.updateHeight(node);
    const balance = this.getBalance(node);

    // Left Left Case
    if (balance > 1 && amount < node.left!.amount) {
      return this.rotateRight(node);
    }
    // Right Right Case
    if (balance < -1 && amount > node.right!.amount) {
      return this.rotateLeft(node);
    }
    // Left Right Case
    if (balance > 1 && amount > node.left!.amount) {
      node.left = this.rotateLeft(node.left!);
      return this.rotateRight(node);
    }
    // Right Left Case
    if (balance < -1 && amount < node.right!.amount) {
      node.right = this.rotateRight(node.right!);
      return this.rotateLeft(node);
    }

    return node;
  }

  delete(amount: number, bidId?: string): void {
    const initialSize = this._size;
    this.root = this._delete(this.root, amount, bidId);
  }

  private _delete(node: AVLNode | null, amount: number, bidId?: string): AVLNode | null {
    if (!node) return node;

    if (amount < node.amount) {
      node.left = this._delete(node.left, amount, bidId);
    } else if (amount > node.amount) {
      node.right = this._delete(node.right, amount, bidId);
    } else {
      if (bidId) {
        node.bidIds = node.bidIds.filter((id) => id !== bidId);
        this._size--;
        if (node.bidIds.length > 0) {
          return node;
        }
      } else {
        this._size -= node.bidIds.length;
      }

      if (!node.left || !node.right) {
        const temp = node.left ? node.left : node.right;
        if (!temp) {
          node = null;
        } else {
          node = temp;
        }
      } else {
        const temp = this._minValueNode(node.right);
        node.amount = temp.amount;
        node.bidIds = [...temp.bidIds];
        node.right = this._delete(node.right, temp.amount);
      }
    }

    if (!node) return node;

    this.updateHeight(node);
    const balance = this.getBalance(node);

    // Left Left Case
    if (balance > 1 && this.getBalance(node.left) >= 0) {
      return this.rotateRight(node);
    }
    // Left Right Case
    if (balance > 1 && this.getBalance(node.left) < 0) {
      node.left = this.rotateLeft(node.left!);
      return this.rotateRight(node);
    }
    // Right Right Case
    if (balance < -1 && this.getBalance(node.right) <= 0) {
      return this.rotateLeft(node);
    }
    // Right Left Case
    if (balance < -1 && this.getBalance(node.right) > 0) {
      node.right = this.rotateRight(node.right!);
      return this.rotateLeft(node);
    }

    return node;
  }

  private _minValueNode(node: AVLNode): AVLNode {
    let current = node;
    while (current.left) {
      current = current.left;
    }
    return current;
  }

  search(amount: number): AVLNode | null {
    let current = this.root;
    while (current) {
      if (amount === current.amount) return current;
      if (amount < current.amount) current = current.left;
      else current = current.right;
    }
    return null;
  }

  inorderTraversal(): AVLNode[] {
    const result: AVLNode[] = [];
    this._inorder(this.root, result);
    return result;
  }

  private _inorder(node: AVLNode | null, result: AVLNode[]): void {
    if (node) {
      this._inorder(node.left, result);
      result.push(node);
      this._inorder(node.right, result);
    }
  }
  
  size(): number {
    return this._size;
  }
}
