import { describe, expect, it } from 'vitest'
import { layoutOrder, unreachable } from './layout'
import { OPERATIONS } from './operations'
import { chainValues } from './tracer'
import type { Snapshot } from './types'

const op = (id: string) => OPERATIONS.find((o) => o.id === id)!
const finalChain = (trace: Snapshot[]) => {
  const last = trace[trace.length - 1]
  return chainValues(last, last.pointers.lst)
}

describe('the operations end with the right chain', () => {
  it('insert first', () => {
    expect(finalChain(op('insertFirst').run([3, 7, 2], 4))).toEqual([4, 3, 7, 2])
    expect(finalChain(op('insertFirst').run([], 4))).toEqual([4])
  })

  it('insert last', () => {
    expect(finalChain(op('insertLast').run([3, 7, 2], 4))).toEqual([3, 7, 2, 4])
    expect(finalChain(op('insertLast').run([], 4))).toEqual([4])
  })

  it('count', () => {
    const trace = op('count').run([3, 7, 2, 7, 5], 0)
    expect(trace[trace.length - 1].values.count).toBe(5)
    expect(op('count').run([], 0).at(-1)!.values.count).toBe(0)
  })

  it('delete the first match only', () => {
    expect(finalChain(op('deleteValue').run([3, 7, 2, 7, 5], 7))).toEqual([3, 2, 7, 5])
    expect(finalChain(op('deleteValue').run([3, 7, 2], 3))).toEqual([7, 2])
    expect(finalChain(op('deleteValue').run([3, 7, 2], 9))).toEqual([3, 7, 2])
    expect(finalChain(op('deleteValue').run([], 9))).toEqual([])
  })

  it('reverse', () => {
    expect(finalChain(op('reverse').run([3, 7, 2, 5], 0))).toEqual([5, 2, 7, 3])
    expect(finalChain(op('reverse').run([1], 0))).toEqual([1])
    expect(finalChain(op('reverse').run([], 0))).toEqual([])
  })
})

describe('every step makes sense on screen', () => {
  for (const operation of OPERATIONS) {
    it(`${operation.id}: starts with the chain as given, and every step names a line of its code`, () => {
      const trace = operation.run([3, 7, 2], 4)
      expect(chainValues(trace[0], trace[0].pointers.lst)).toEqual([3, 7, 2])
      const keys = new Set(operation.code.unit4.map((l) => l.key))
      for (const step of trace.slice(1)) {
        expect(keys.has(step.line), `${operation.id}: no line "${step.line}"`).toBe(true)
        expect(step.note.length).toBeGreaterThan(0)
      }
    })
  }

  it('steps are pictures, not the same object changing', () => {
    const trace = op('reverse').run([3, 7, 2], 0)
    expect(chainValues(trace[0], trace[0].pointers.lst)).toEqual([3, 7, 2])
  })
})

describe('layout', () => {
  it('a node inserted first stands first from the moment it appears', () => {
    const trace = op('insertFirst').run([3, 7], 4)
    const order = layoutOrder(trace)
    const byId = new Map(trace.at(-1)!.nodes.map((n) => [n.id, n.value]))
    expect(order.map((id) => byId.get(id))).toEqual([4, 3, 7])
  })

  it('reversing keeps the nodes in place: only the arrows turn', () => {
    const trace = op('reverse').run([3, 7, 2], 0)
    const byId = new Map(trace[0].nodes.map((n) => [n.id, n.value]))
    expect(layoutOrder(trace).map((id) => byId.get(id))).toEqual([3, 7, 2])
  })

  it('a deleted node is unreachable', () => {
    const trace = op('deleteValue').run([3, 7, 2], 7)
    const last = trace.at(-1)!
    const gone = [...unreachable(last)].map((id) => last.nodes.find((n) => n.id === id)!.value)
    expect(gone).toEqual([7])
  })
})
