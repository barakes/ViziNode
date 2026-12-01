import { describe, expect, it } from 'vitest'
import { parseTree } from './treeParse'
import { TREE_OPERATIONS } from './treeOperations'
import { treeLayout } from './treeTracer'
import type { TreeSnapshot } from './types'

//        5
//      /   \
//     3     8
//    / \     \
//   1   4     9
const TREE = [5, 3, 8, 1, 4, null, 9]

const op = (id: string) => TREE_OPERATIONS.find((o) => o.id === id)!
const printed = (trace: TreeSnapshot[]) => {
  const last = trace.at(-1)!
  return last.output.map((id) => last.nodes.find((n) => n.id === id)!.value)
}
const result = (id: string, levels: (number | null)[], x = 0) => op(id).run(levels, x).at(-1)!.values.result

describe('reading a tree', () => {
  it('reads levels with null', () => {
    expect(parseTree('5, 3, 8, 1, 4, null, 9')).toEqual(TREE)
    expect(parseTree('5 3 8 - 4')).toEqual([5, 3, 8, null, 4])
    expect(parseTree('5, null, null')).toEqual([5])
    expect(parseTree('')).toEqual([])
  })

  it('says what is wrong', () => {
    expect(typeof parseTree('null, 3')).toBe('string')
    expect(typeof parseTree('5, abc')).toBe('string')
    expect(typeof parseTree('5, null, null, 7')).toBe('string') // 7 has no parent
    expect(typeof parseTree(Array.from({ length: 16 }, (_, i) => i).join(','))).toBe('string')
    // A path going right, 6 levels deep.
    expect(typeof parseTree('1, null, 2, null, 3, null, 4, null, 5, null, 6')).toBe('string')
    expect(parseTree('1, null, 2, null, 3, null, 4, null, 5')).toEqual([1, null, 2, null, 3, null, 4, null, 5])
  })
})

describe('traversals print in the right order', () => {
  it('pre, in and post order', () => {
    expect(printed(op('preOrder').run(TREE, 0))).toEqual([5, 3, 1, 4, 8, 9])
    expect(printed(op('inOrder').run(TREE, 0))).toEqual([1, 3, 4, 5, 8, 9])
    expect(printed(op('postOrder').run(TREE, 0))).toEqual([1, 4, 3, 9, 8, 5])
    expect(printed(op('inOrder').run([], 0))).toEqual([])
  })
})

describe('recursive methods return the right value', () => {
  it('count, sum, leaves, height', () => {
    expect(result('count', TREE)).toBe(6)
    expect(result('count', [])).toBe(0)
    expect(result('sum', TREE)).toBe(30)
    expect(result('leaves', TREE)).toBe(3)
    expect(result('leaves', [7])).toBe(1)
    expect(result('height', TREE)).toBe(2)
    expect(result('height', [7])).toBe(0)
    expect(result('height', [])).toBe(-1)
  })

  it('max and exists', () => {
    expect(result('max', TREE)).toBe(9)
    expect(result('max', [-5, -9, -2])).toBe(-2)
    expect(result('exists', TREE, 4)).toBe('true')
    expect(result('exists', TREE, 7)).toBe('false')
  })
})

describe('every step makes sense on screen', () => {
  for (const operation of TREE_OPERATIONS) {
    it(`${operation.id}: names a line of its code, and ends with an empty stack`, () => {
      const trace = operation.run(TREE, 4)
      const keys = new Set(operation.code.unit4.map((l) => l.key))
      for (const step of trace) {
        expect(keys.has(step.line), `no line "${step.line}"`).toBe(true)
        expect(step.note.length).toBeGreaterThan(0)
      }
      expect(trace.at(-1)!.frames).toEqual([])
    })
  }

  it('the stack grows as deep as the tree, plus the call on null', () => {
    const deepest = Math.max(...op('count').run(TREE, 0).map((s) => s.frames.length))
    expect(deepest).toBe(4)
  })

  it('a call on null knows whose child it is', () => {
    const trace = op('count').run([5, 3], 0)
    const parents = trace.flatMap((s) => s.frames)
      .filter((f) => f.node === null && f.side === 'right')
      .map((f) => trace[0].nodes.find((n) => n.id === f.parent)!.value)
    expect(new Set(parents)).toEqual(new Set([3, 5]))
  })

  it('max never calls on null', () => {
    expect(op('max').run(TREE, 0).some((s) => s.frames.some((f) => f.node === null))).toBe(false)
  })
})

describe('layout', () => {
  it('columns follow the in-order walk, rows the depth', () => {
    const snapshot = op('count').run(TREE, 0)[0]
    const places = treeLayout(snapshot)
    const byValue = new Map(snapshot.nodes.map((n) => [n.value, places.get(n.id)!]))
    expect(byValue.get(1)).toEqual({ col: 0, row: 2 })
    expect(byValue.get(5)).toEqual({ col: 3, row: 0 })
    expect(byValue.get(9)).toEqual({ col: 5, row: 2 })
  })
})
