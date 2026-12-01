import { describe, expect, it } from 'vitest'
import { QUEUE_OPERATIONS } from './queueOperations'
import type { LinearSnapshot } from './types'

// Head first: 3 leaves first.
const Q = [3, 7, 2, 7, 9]

const op = (id: string) => QUEUE_OPERATIONS.find((o) => o.id === id)!
const contents = (snapshot: LinearSnapshot, name: string) =>
  snapshot.containers.find((c) => c.name === name)!.items.map((i) => snapshot.values[i])
const finalQ = (trace: LinearSnapshot[]) => contents(trace.at(-1)!, 'q')
const result = (trace: LinearSnapshot[], name: string) => trace.at(-1)!.vars[name]

describe('walking with restore: the queue comes back as it was', () => {
  it('size, sum, exists, last', () => {
    let trace = op('size').run(Q, 0, '')
    expect(result(trace, 'count')).toBe(5)
    expect(finalQ(trace)).toEqual(Q)
    trace = op('sum').run(Q, 0, '')
    expect(result(trace, 'sum')).toBe(28)
    expect(finalQ(trace)).toEqual(Q)
    trace = op('exists').run(Q, 2, '')
    expect(result(trace, 'found')).toBe('true')
    expect(finalQ(trace)).toEqual(Q)
    expect(result(op('exists').run(Q, 5, ''), 'found')).toBe('false')
    trace = op('last').run(Q, 0, '')
    expect(result(trace, 'last')).toBe(9)
    expect(finalQ(trace)).toEqual(Q)
  })
})

describe('changing the queue', () => {
  it('remove every x', () => {
    expect(finalQ(op('removeAll').run(Q, 7, ''))).toEqual([3, 2, 9])
  })

  it('reverse with a stack', () => {
    const trace = op('reverse').run(Q, 0, '')
    expect(finalQ(trace)).toEqual([9, 7, 2, 7, 3])
    expect(trace.at(-1)!.containers.map((c) => c.kind)).toEqual(['queue', 'stack'])
  })

  it('copy is the same, with new items', () => {
    const last = op('copy').run(Q, 0, '').at(-1)!
    expect(contents(last, 'copy')).toEqual(Q)
    expect(contents(last, 'q')).toEqual(Q)
  })

  it('merge two sorted queues', () => {
    const last = op('merge').run([1, 4, 9], 0, '', [2, 3, 10, 12]).at(-1)!
    expect(contents(last, 'result')).toEqual([1, 2, 3, 4, 9, 10, 12])
    expect(contents(last, 'q1')).toEqual([])
    expect(contents(op('merge').run([], 0, '', [5]).at(-1)!, 'result')).toEqual([5])
  })
})

describe('every step makes sense on screen', () => {
  for (const operation of QUEUE_OPERATIONS) {
    it(`${operation.id}: names a line of its code`, () => {
      const trace = operation.run(Q, 7, '', [1, 8])
      const keys = new Set(operation.code.unit4.map((l) => l.key))
      for (const step of trace) {
        expect(keys.has(step.line), `no line "${step.line}"`).toBe(true)
        expect(step.note.length).toBeGreaterThan(0)
      }
    })
  }
})
