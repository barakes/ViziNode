import type { NodeId, Snapshot } from './types'

/** The node ids of the chain that starts at `head`, in order (stops at a loop). */
export function chainIds(snapshot: Snapshot, head: NodeId | null): NodeId[] {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]))
  const ids: NodeId[] = []
  let pos = head
  while (pos !== null && !ids.includes(pos)) {
    ids.push(pos)
    pos = byId.get(pos)!.next
  }
  return ids
}

/**
 * Where each node stands, for the whole run. The nodes stay in place while the arrows change:
 * that's what makes a reversal visible. The starting chain keeps its order, and a new node is put
 * where it ends up (a node inserted first stands first from the moment it's created).
 * New nodes outside the chain (a copy, a split) stand after it, one new chain after the other.
 */
export function layoutOrder(trace: Snapshot[]): NodeId[] {
  const first = trace[0]
  const last = trace[trace.length - 1]
  const order = chainIds(first, first.pointers.lst)
  const finalOrder = chainIds(last, last.pointers.lst)
  const everyId = [...new Set(trace.flatMap((s) => s.nodes.map((n) => n.id)))]
  // Where the new chains stand: in the order their variables were made (evens before odds).
  const newChains = [...new Set(Object.values(last.pointers).flatMap((head) => chainIds(last, head)))]
  const rank = (id: NodeId) => (newChains.includes(id) ? newChains.indexOf(id) : newChains.length)
  const outside: NodeId[] = []
  for (const id of everyId) {
    if (order.includes(id)) continue
    const at = finalOrder.indexOf(id)
    let placed = false
    for (let k = at + 1; at >= 0 && k < finalOrder.length; k++) {
      const before = order.indexOf(finalOrder[k])
      if (before >= 0) {
        order.splice(before, 0, id)
        placed = true
        break
      }
    }
    if (!placed) outside.push(id)
  }
  outside.sort((a, b) => rank(a) - rank(b))
  return [...order, ...outside]
}

/** Where a node stands: which row, and which place in the row. */
export interface Place {
  row: number
  col: number
}

/**
 * Rows and places for the whole run. One chain: one row (see layoutOrder).
 * Two chains (lst1 and lst2): each in its own row, and nodes made during the run in a row under them,
 * in the order of the chain they end up in.
 */
export function layout(trace: Snapshot[]): Map<NodeId, Place> {
  const first = trace[0]
  if (!('lst2' in first.pointers)) {
    return new Map(layoutOrder(trace).map((id, col) => [id, { row: 0, col }]))
  }
  const last = trace[trace.length - 1]
  const rows = [chainIds(first, first.pointers.lst1), chainIds(first, first.pointers.lst2)]
  const known = new Set(rows.flat())
  const newChains = [...new Set(Object.values(last.pointers).flatMap((head) => chainIds(last, head)))]
  const rank = (id: NodeId) => (newChains.includes(id) ? newChains.indexOf(id) : newChains.length)
  const everyId = [...new Set(trace.flatMap((s) => s.nodes.map((n) => n.id)))]
  rows.push(everyId.filter((id) => !known.has(id)).sort((a, b) => rank(a) - rank(b)))
  const places = new Map<NodeId, Place>()
  rows.filter((r) => r.length > 0).forEach((r, row) => r.forEach((id, col) => places.set(id, { row, col })))
  return places
}

/** Nodes no variable can reach any more: in Java, the garbage collector will take them. */
export function unreachable(snapshot: Snapshot): Set<NodeId> {
  const reached = new Set<NodeId>()
  for (const start of [...Object.values(snapshot.pointers), ...Object.values(snapshot.hidden)]) {
    for (const id of chainIds(snapshot, start)) reached.add(id)
  }
  return new Set(snapshot.nodes.map((n) => n.id).filter((id) => !reached.has(id)))
}
