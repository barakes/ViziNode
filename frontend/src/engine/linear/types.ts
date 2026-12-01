import type { CodeLine, CodeStyle } from '../types'

// Stacks and queues (Stack<T> and Queue<T> in unit 4). Every item keeps its id while it moves,
// so the picture can show it jumping from one structure to another.

export type ItemId = number
export type ItemValue = number | string

export interface Container {
  name: string
  kind: 'stack' | 'queue'
  /** A stack: bottom first, top last. A queue: head first, tail last. */
  items: ItemId[]
}

export interface LinearSnapshot {
  /** In the order they were made: the one the method got first. */
  containers: Container[]
  /** Every item's value. */
  values: Record<ItemId, ItemValue>
  /** Variables that hold an item taken out (int v = s.pop()). */
  held: Record<string, ItemId | null>
  /** Plain variables (count, found...). */
  vars: Record<string, number | string>
  /** The item that moved in this step, to mark it. */
  moved: ItemId | null
  /** For a method that reads a text (balanced brackets): the text and where it stands. */
  text?: { chars: string; at: number }
  line: string
  note: string
}

export type LinearOperationGroup = 'walk' | 'change' | 'more'

export interface LinearOperation {
  id: string
  title: string
  group: LinearOperationGroup
  needsValue: boolean
  needsItems?: boolean
  /** The input is a text of brackets, not values. */
  textInput?: boolean
  /** Two structures from the user (merging two queues). */
  needsSecond?: boolean
  /** Both must be sorted, smallest first (merging). */
  needsSorted?: boolean
  code: Record<CodeStyle, CodeLine[]>
  run: (values: number[], x: number, text: string, second?: number[]) => LinearSnapshot[]
}
