import type { CodeLine, CodeStyle, NodeId } from '../types'

// A binary tree (BinNode<T> in unit 4): a value, a left child and a right child.

export interface TreeNode {
  id: NodeId
  value: number
  left: NodeId | null
  right: NodeId | null
}

/** One call of a recursive method, as it sits on the call stack. */
export interface Frame {
  /** The method's name: count, height... */
  fn: string
  /** Its other arguments, as shown on the stack: insert(50, 45). */
  args?: string
  /** The name of the variable on its node in the picture: t, or cur in a loop. */
  pointer?: string
  /** The node it got as t. null = a call on an empty child. */
  node: NodeId | null
  /** For a call on null: whose child it is, so the picture can show where. */
  parent: NodeId | null
  side: 'left' | 'right' | null
  /** Its local variables (left = 2...). */
  locals: Record<string, number | string>
  /** What it returns, shown for the one step before it leaves the stack. */
  returns?: string
}

export interface TreeSnapshot {
  nodes: TreeNode[]
  /** The call stack, the first call first. The last one is the call running now. */
  frames: Frame[]
  /** The nodes printed so far, in order (for the traversals). */
  output: NodeId[]
  /** The queue, head first (only in the level-order walk). */
  queue?: NodeId[]
  /** Plain values outside the calls (x, the final result). */
  values: Record<string, number | string>
  line: string
  note: string
}

export type TreeOperationGroup = 'traverse' | 'compute' | 'bst' | 'reshape'

export interface TreeOperation {
  id: string
  title: string
  group: TreeOperationGroup
  needsValue: boolean
  /** Does it need at least one node (the biggest value)? */
  needsNodes?: boolean
  /** Does it print (the traversals)? Then the output is shown. */
  prints?: boolean
  /**
   * How the tree is given: by its levels (5, 3, 8, null, 4), or as values inserted one by one
   * into a binary search tree (50, 30, 70), which always makes a search tree.
   */
  input?: 'levels' | 'inserts'
  code: Record<CodeStyle, CodeLine[]>
  run: (tree: (number | null)[], x: number) => TreeSnapshot[]
}
