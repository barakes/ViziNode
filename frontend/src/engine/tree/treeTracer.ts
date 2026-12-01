import type { NodeId } from '../types'
import type { Frame, TreeNode, TreeSnapshot } from './types'

/**
 * Runs a recursive method for real, on a model of the tree, and takes a picture after every line.
 * Every call goes on the stack (enter) and leaves it (leave), so the picture shows the whole stack.
 */
export class TreeTracer {
  private nodes = new Map<NodeId, TreeNode>()
  private nextId = 1
  root: NodeId | null = null
  readonly frames: Frame[] = []
  readonly output: NodeId[] = []
  /** The queue of the level-order walk; undefined when the method has no queue. */
  queue?: NodeId[]
  readonly values: Record<string, number | string> = {}
  readonly steps: TreeSnapshot[] = []

  /** Builds the tree from its levels, left to right; null = no node there (as in parseTree). */
  constructor(levels: (number | null)[]) {
    if (levels.length === 0 || levels[0] === null) return
    this.root = this.newNode(levels[0])
    const waiting: NodeId[] = [this.root]
    let i = 1
    while (waiting.length > 0 && i < levels.length) {
      const parent = this.nodes.get(waiting.shift()!)!
      for (const side of ['left', 'right'] as const) {
        const value = i < levels.length ? levels[i++] : null
        if (value !== null && value !== undefined) {
          parent[side] = this.newNode(value)
          waiting.push(parent[side]!)
        }
      }
    }
  }

  /** A binary search tree, made by inserting the values one by one (smaller left, the rest right). */
  static fromInserts(values: number[]): TreeTracer {
    const t = new TreeTracer([])
    for (const value of values) {
      if (t.root === null) {
        t.root = t.newNode(value)
        continue
      }
      let pos = t.root
      for (;;) {
        const side = value < t.getValue(pos) ? 'left' : 'right'
        const next = t.node(pos)[side]
        if (next === null) {
          t.node(pos)[side] = t.newNode(value)
          break
        }
        pos = next
      }
    }
    return t
  }

  /** How many levels the tree has (0 when it's empty). */
  depth(id: NodeId | null = this.root): number {
    if (id === null) return 0
    return 1 + Math.max(this.depth(this.getLeft(id)), this.depth(this.getRight(id)))
  }

  newNode(value: number, left: NodeId | null = null, right: NodeId | null = null): NodeId {
    const id = this.nextId++
    this.nodes.set(id, { id, value, left, right })
    return id
  }

  private node(id: NodeId | null): TreeNode {
    if (id === null) throw new Error('t is null')
    return this.nodes.get(id)!
  }

  getValue(id: NodeId | null): number {
    return this.node(id).value
  }

  getLeft(id: NodeId | null): NodeId | null {
    return this.node(id).left
  }

  getRight(id: NodeId | null): NodeId | null {
    return this.node(id).right
  }

  hasLeft(id: NodeId | null): boolean {
    return this.node(id).left !== null
  }

  hasRight(id: NodeId | null): boolean {
    return this.node(id).right !== null
  }

  setLeft(id: NodeId | null, child: NodeId | null): void {
    this.node(id).left = child
  }

  setRight(id: NodeId | null, child: NodeId | null): void {
    this.node(id).right = child
  }

  /** A new call goes on the stack. parent and side say whose child t is (for a call on null). */
  enter(fn: string, node: NodeId | null, parent: NodeId | null = null, side: 'left' | 'right' | null = null, args?: string): void {
    this.frames.push({ fn, node, parent, side, locals: {}, args })
  }

  /** The call running now. */
  get top(): Frame {
    return this.frames[this.frames.length - 1]
  }

  /** The call returns: one picture with what it returns, then it leaves the stack. */
  leave(line: string, note: string, returns?: string): void {
    if (returns !== undefined) this.top.returns = returns
    this.step(line, note)
    this.frames.pop()
  }

  print(id: NodeId): void {
    this.output.push(id)
  }

  /** Takes a picture of this moment. */
  step(line: string, note: string): void {
    this.steps.push({
      nodes: [...this.nodes.values()].map((n) => ({ ...n })),
      frames: this.frames.map((f) => ({ ...f, locals: { ...f.locals } })),
      output: [...this.output],
      queue: this.queue ? [...this.queue] : undefined,
      values: { ...this.values },
      line,
      note,
    })
  }
}

/**
 * Who stands where: each node's column is its place in an in-order walk, and its row is its depth.
 * More than one tree (a copy being built): each tree stands to the right of the one before, with a gap.
 */
export function treeLayout(snapshot: TreeSnapshot): Map<NodeId, { col: number; row: number }> {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]))
  const children = new Set(snapshot.nodes.flatMap((n) => [n.left, n.right]).filter((c) => c !== null))
  // The roots in the order they were made: the original tree first.
  const roots = snapshot.nodes.filter((n) => !children.has(n.id)).map((n) => n.id).sort((a, b) => a - b)
  const places = new Map<NodeId, { col: number; row: number }>()
  let col = 0
  const walk = (id: NodeId | null, row: number) => {
    if (id === null) return
    const node = byId.get(id)!
    walk(node.left, row + 1)
    places.set(id, { col: col++, row })
    walk(node.right, row + 1)
  }
  roots.forEach((root, i) => {
    if (i > 0) col++ // a gap between trees
    walk(root, 0)
  })
  return places
}
