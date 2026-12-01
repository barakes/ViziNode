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

/** Nodes no variable can reach any more: in Java, the garbage collector will take them. */
export function unreachable(snapshot: Snapshot): Set<NodeId> {
  const reached = new Set<NodeId>()
  for (const start of [...Object.values(snapshot.pointers), ...Object.values(snapshot.hidden)]) {
    for (const id of chainIds(snapshot, start)) reached.add(id)
  }
  return new Set(snapshot.nodes.map((n) => n.id).filter((id) => !reached.has(id)))
}
