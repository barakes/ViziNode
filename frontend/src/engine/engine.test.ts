import { describe, expect, it } from 'vitest'
import { layoutOrder, unreachable } from './layout'
import { OPERATIONS } from './operations'
import { isSorted } from './parse'
import { isCorrect, QUESTIONS } from './questions'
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

  it('insert into a sorted chain', () => {
    expect(finalChain(op('insertSorted').run([2, 5, 9], 7))).toEqual([2, 5, 7, 9])
    expect(finalChain(op('insertSorted').run([2, 5, 9], 1))).toEqual([1, 2, 5, 9])
    expect(finalChain(op('insertSorted').run([2, 5, 9], 12))).toEqual([2, 5, 9, 12])
    expect(finalChain(op('insertSorted').run([2, 5, 9], 5))).toEqual([2, 5, 5, 9])
    expect(finalChain(op('insertSorted').run([], 7))).toEqual([7])
  })

  it('remove duplicates, keeping the first of each value', () => {
    expect(finalChain(op('removeDuplicates').run([3, 7, 3, 3, 5, 7], 0))).toEqual([3, 7, 5])
    expect(finalChain(op('removeDuplicates').run([1, 1], 0))).toEqual([1])
    expect(finalChain(op('removeDuplicates').run([4, 8, 2], 0))).toEqual([4, 8, 2])
    expect(finalChain(op('removeDuplicates').run([], 0))).toEqual([])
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

  it('a node inserted into a sorted chain stands where it belongs', () => {
    const trace = op('insertSorted').run([2, 5, 9], 7)
    const byId = new Map(trace.at(-1)!.nodes.map((n) => [n.id, n.value]))
    expect(layoutOrder(trace).map((id) => byId.get(id))).toEqual([2, 5, 7, 9])
  })

  it('removed duplicates are unreachable', () => {
    const last = op('removeDuplicates').run([3, 7, 3, 7], 0).at(-1)!
    const gone = [...unreachable(last)].map((id) => last.nodes.find((n) => n.id === id)!.value)
    expect(gone.sort()).toEqual([3, 7])
  })

  it('a deleted node is unreachable', () => {
    const trace = op('deleteValue').run([3, 7, 2], 7)
    const last = trace.at(-1)!
    const gone = [...unreachable(last)].map((id) => last.nodes.find((n) => n.id === id)!.value)
    expect(gone).toEqual([7])
  })
})

describe('sorted input', () => {
  it('knows a sorted chain', () => {
    expect(isSorted([2, 5, 5, 9])).toBe(true)
    expect(isSorted([])).toBe(true)
    expect(isSorted([3, 7, 2])).toBe(false)
  })
})

describe('the questions', () => {
  for (const question of QUESTIONS) {
    it(`${question.id}: the run agrees with the answer, and every step names a line of the code`, () => {
      const trace = question.run()
      const last = trace.at(-1)!
      const keys = new Set(question.code.map((l) => l.key))
      for (const step of trace) expect(keys.has(step.line), `no line "${step.line}"`).toBe(true)
      if (question.kind === 'chain') {
        expect(chainValues(last, last.hidden.caller ?? null)).toEqual(question.answer)
      } else if (question.kind === 'returns') {
        expect(last.note).toContain(String(question.answer))
        expect(isCorrect(question, question.answer as number)).toBe(true)
      } else {
        expect((question.answer as number) < question.choices!.length).toBe(true)
      }
    })
  }

  it('a question never makes the chain look like garbage just because its own lst moved on', () => {
    const trace = QUESTIONS.find((q) => q.id === 'count-rises')!.run()
    expect(unreachable(trace.at(-1)!).size).toBe(0)
  })

  it('checks answers', () => {
    const chain = QUESTIONS.find((q) => q.kind === 'chain')!
    expect(isCorrect(chain, chain.answer as number[])).toBe(true)
    expect(isCorrect(chain, [1, 2])).toBe(false)
    const returns = QUESTIONS.find((q) => q.kind === 'returns')!
    expect(isCorrect(returns, -1)).toBe(false)
  })
})
