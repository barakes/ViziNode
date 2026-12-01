import { describe, expect, it } from 'vitest'
import { parseBrackets, parseItems } from './linearParse'
import { STACK_OPERATIONS } from './stackOperations'
import type { LinearSnapshot } from './types'

// Bottom first: 9 is on top.
const S = [3, 7, 2, 7, 9]

const op = (id: string) => STACK_OPERATIONS.find((o) => o.id === id)!
const contents = (snapshot: LinearSnapshot, name: string) =>
  snapshot.containers.find((c) => c.name === name)!.items.map((i) => snapshot.values[i])
const finalS = (trace: LinearSnapshot[]) => contents(trace.at(-1)!, 's')
const result = (trace: LinearSnapshot[], name: string) => trace.at(-1)!.vars[name]

describe('reading input', () => {
  it('values and brackets', () => {
    expect(parseItems('3, 7 2')).toEqual([3, 7, 2])
    expect(typeof parseItems('1,2,3,4,5,6,7,8,9')).toBe('string')
    expect(parseBrackets('( [ ] )')).toBe('([])')
    expect(typeof parseBrackets('(a)')).toBe('object')
  })
})

describe('walking with restore: the stack comes back as it was', () => {
  it('size, sum, exists, bottom', () => {
    let trace = op('size').run(S, 0, '')
    expect(result(trace, 'count')).toBe(5)
    expect(finalS(trace)).toEqual(S)
    trace = op('sum').run(S, 0, '')
    expect(result(trace, 'sum')).toBe(28)
    expect(finalS(trace)).toEqual(S)
    trace = op('exists').run(S, 7, '')
    expect(result(trace, 'found')).toBe('true')
    expect(finalS(trace)).toEqual(S)
    expect(result(op('exists').run(S, 5, ''), 'found')).toBe('false')
    trace = op('bottom').run(S, 0, '')
    expect(result(trace, 'bottom')).toBe(3)
    expect(finalS(trace)).toEqual(S)
  })

  it('exists stops as soon as it finds', () => {
    const trace = op('exists').run(S, 7, '')
    const deepest = Math.max(...trace.map((s) => s.containers.find((c) => c.name === 'temp')?.items.length ?? 0))
    expect(deepest).toBe(2) // 9, then 7
  })
})

describe('changing the stack', () => {
  it('push to the bottom', () => {
    expect(finalS(op('pushBottom').run(S, 4, ''))).toEqual([4, 3, 7, 2, 7, 9])
    expect(finalS(op('pushBottom').run([], 4, ''))).toEqual([4])
  })

  it('remove every x', () => {
    expect(finalS(op('removeAll').run(S, 7, ''))).toEqual([3, 2, 9])
  })

  it('reverse', () => {
    expect(finalS(op('reverse').run(S, 0, ''))).toEqual([9, 7, 2, 7, 3])
  })

  it('copy is the same, with new items', () => {
    const last = op('copy').run(S, 0, '').at(-1)!
    expect(contents(last, 'copy')).toEqual(S)
    expect(contents(last, 's')).toEqual(S)
    const sItems = new Set(last.containers.find((c) => c.name === 's')!.items)
    expect(last.containers.find((c) => c.name === 'copy')!.items.some((i) => sItems.has(i))).toBe(false)
  })

  it('sort: smallest on top', () => {
    expect(finalS(op('sort').run([5, 1, 4, 2, 3], 0, ''))).toEqual([5, 4, 3, 2, 1])
    expect(finalS(op('sort').run(S, 0, ''))).toEqual([9, 7, 7, 3, 2])
  })
})

describe('balanced brackets', () => {
  const check = (text: string) => result(op('balanced').run([], 0, text), 'result')
  it('says true and false', () => {
    expect(check('([]{})')).toBe('true')
    expect(check('')).toBe('true')
    expect(check('([)]')).toBe('false')
    expect(check('(()')).toBe('false')
    expect(check('())')).toBe('false')
  })
})

describe('every step makes sense on screen', () => {
  for (const operation of STACK_OPERATIONS) {
    it(`${operation.id}: names a line of its code`, () => {
      const trace = operation.run(S, 7, '([]{})')
      const keys = new Set(operation.code.unit4.map((l) => l.key))
      for (const step of trace) {
        expect(keys.has(step.line), `no line "${step.line}"`).toBe(true)
        expect(step.note.length).toBeGreaterThan(0)
      }
    })
  }

  it('an item that moves keeps its id', () => {
    const trace = op('reverse').run([1, 2], 0, '')
    const first = trace[0].containers[0].items
    const last = trace.at(-1)!.containers[0].items
    expect([...last].sort()).toEqual([...first].sort())
  })
})
