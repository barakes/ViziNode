// The engine knows nodes, links and variables. It knows nothing about the screen.

export type NodeId = number

export interface ChainNode {
  id: NodeId
  value: number
  next: NodeId | null
}

/** One moment in the run: everything the picture, the code and the variables need. */
export interface Snapshot {
  nodes: ChainNode[]
  /** Variables that point at nodes (lst, pos, prev, n...). null = points at nothing. */
  pointers: Record<string, NodeId | null>
  /**
   * References the picture doesn't show, but that keep nodes alive. In a question the method gets `lst`
   * as a parameter, so when it moves `lst` forward the caller still holds the head: those nodes aren't garbage.
   */
  hidden: Record<string, NodeId | null>
  /** Plain variables (count, x...). */
  values: Record<string, number | string>
  /** Which line of the code runs now (its key, the same in every code style). */
  line: string
  /** A short explanation, in Hebrew, of what this step does. */
  note: string
}

/** Code styles: how the same steps are written. Only the Mahat (unit 4) style for now. */
export type CodeStyle = 'unit4'

export interface CodeLine {
  key: string
  text: string
}

/** The groups the operations are listed under. */
export type OperationGroup = 'insert' | 'delete' | 'walk' | 'reshape' | 'two'

export interface Operation {
  id: string
  title: string
  group: OperationGroup
  /** Does it need a value from the user (the x in "insert x")? */
  needsValue: boolean
  /** Does it only make sense on a chain sorted from small to big (sorted insert)? */
  needsSorted?: boolean
  /** Does it need a place in the chain (the k in "insert after the k-th node")? */
  needsK?: boolean
  /** Does it need at least one node (the biggest value, the middle)? */
  needsNodes?: boolean
  /** Does it work on two chains (merge, concat, equals)? Then they're lst1 and lst2. */
  needsSecond?: boolean
  code: Record<CodeStyle, CodeLine[]>
  run: (values: number[], x: number, k?: number, second?: number[]) => Snapshot[]
}
