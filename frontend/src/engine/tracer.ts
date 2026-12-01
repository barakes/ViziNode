import type { ChainNode, NodeId, Snapshot } from './types'

/**
 * Runs an operation for real, on a model of the chain, and takes a picture after every line.
 * The operations in operations.ts are written with it almost like the Java they show.
 */
export class Tracer {
  private nodes = new Map<NodeId, ChainNode>()
  private nextId = 1
  readonly pointers: Record<string, NodeId | null> = {}
  readonly values: Record<string, number | string> = {}
  private readonly hidden: Record<string, NodeId | null> = {}
  readonly steps: Snapshot[] = []

  /**
   * Builds the starting chain and points `lst` at it.
   * callerKeepsHead: `lst` is a parameter (as in a question), so the caller still holds the head.
   * second: two chains (merge, concat, equals). Then they're `lst1` and `lst2`, both parameters,
   * so the caller holds both heads even when the method moves lst1 and lst2 forward.
   */
  constructor(values: number[], options: { callerKeepsHead?: boolean; second?: number[] } = {}) {
    if (options.second) {
      this.pointers.lst1 = this.build(values)
      this.pointers.lst2 = this.build(options.second)
      this.hidden.caller1 = this.pointers.lst1
      this.hidden.caller2 = this.pointers.lst2
      return
    }
    this.pointers.lst = this.build(values)
    if (options.callerKeepsHead) this.hidden.caller = this.pointers.lst
  }

  private build(values: number[]): NodeId | null {
    let head: NodeId | null = null
    for (let i = values.length - 1; i >= 0; i--) {
      head = this.newNode(values[i], head)
    }
    return head
  }

  newNode(value: number, next: NodeId | null = null): NodeId {
    const id = this.nextId++
    this.nodes.set(id, { id, value, next })
    return id
  }

  node(id: NodeId | null, name = 'node'): ChainNode {
    if (id === null) {
      // The same thing Java would do: a NullPointerException. The operations are written so it never happens.
      throw new Error(`${name} is null`)
    }
    return this.nodes.get(id)!
  }

  getValue(id: NodeId | null): number {
    return this.node(id).value
  }

  getNext(id: NodeId | null): NodeId | null {
    return this.node(id).next
  }

  hasNext(id: NodeId | null): boolean {
    return this.node(id).next !== null
  }

  setValue(id: NodeId | null, value: number): void {
    this.node(id).value = value
  }

  setNext(id: NodeId | null, next: NodeId | null): void {
    this.node(id).next = next
  }

  /** Takes a picture of this moment. */
  step(line: string, note: string): void {
    this.steps.push({
      nodes: [...this.nodes.values()].map((n) => ({ ...n })),
      pointers: { ...this.pointers },
      hidden: { ...this.hidden },
      values: { ...this.values },
      line,
      note,
    })
  }
}

/** The values of the chain that starts at `head`, in order. Stops if a loop would make it endless. */
export function chainValues(snapshot: Snapshot, head: NodeId | null): number[] {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]))
  const result: number[] = []
  const seen = new Set<NodeId>()
  let pos = head
  while (pos !== null && !seen.has(pos)) {
    seen.add(pos)
    const node = byId.get(pos)!
    result.push(node.value)
    pos = node.next
  }
  return result
}
