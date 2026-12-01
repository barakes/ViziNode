import type { Container, ItemId, ItemValue, LinearSnapshot } from './types'

/**
 * Runs a method on stacks and queues for real and takes a picture after every line.
 * pop moves an item out; push moves the same item in: that's what makes it jump on screen.
 */
export class LinearTracer {
  private values = new Map<ItemId, ItemValue>()
  private nextId = 1
  readonly containers: Container[] = []
  readonly held: Record<string, ItemId | null> = {}
  readonly vars: Record<string, number | string> = {}
  readonly steps: LinearSnapshot[] = []
  moved: ItemId | null = null
  text?: { chars: string; at: number }

  newItem(value: ItemValue): ItemId {
    const id = this.nextId++
    this.values.set(id, value)
    return id
  }

  /** A new, empty stack. values: what's in it at the start, bottom first. */
  stack(name: string, values: ItemValue[] = []): void {
    this.containers.push({ name, kind: 'stack', items: values.map((v) => this.newItem(v)) })
  }

  /** A new queue. values: what's in it at the start, head first. */
  queue(name: string, values: ItemValue[] = []): void {
    this.containers.push({ name, kind: 'queue', items: values.map((v) => this.newItem(v)) })
  }

  /** Into a queue: at the tail. */
  insert(name: string, item: ItemId): void {
    this.get(name).items.push(item)
    this.moved = item
  }

  /** Out of a queue: from the head. */
  remove(name: string): ItemId {
    const item = this.get(name).items.shift()
    if (item === undefined) throw new Error(`${name} is empty`)
    this.moved = item
    return item
  }

  head(name: string): ItemId {
    const items = this.get(name).items
    if (items.length === 0) throw new Error(`${name} is empty`)
    return items[0]
  }

  private get(name: string): Container {
    return this.containers.find((c) => c.name === name)!
  }

  isEmpty(name: string): boolean {
    return this.get(name).items.length === 0
  }

  size(name: string): number {
    return this.get(name).items.length
  }

  push(name: string, item: ItemId): void {
    this.get(name).items.push(item)
    this.moved = item
  }

  pop(name: string): ItemId {
    const item = this.get(name).items.pop()
    if (item === undefined) throw new Error(`${name} is empty`)
    this.moved = item
    return item
  }

  top(name: string): ItemId {
    const items = this.get(name).items
    if (items.length === 0) throw new Error(`${name} is empty`)
    return items[items.length - 1]
  }

  valueOf(item: ItemId): ItemValue {
    return this.values.get(item)!
  }

  /** The values in a container, bottom (or head) first. */
  contents(name: string): ItemValue[] {
    return this.get(name).items.map((i) => this.valueOf(i))
  }

  /** Takes a picture of this moment. */
  step(line: string, note: string): void {
    this.steps.push({
      containers: this.containers.map((c) => ({ ...c, items: [...c.items] })),
      values: Object.fromEntries(this.values),
      held: { ...this.held },
      vars: { ...this.vars },
      moved: this.moved,
      text: this.text ? { ...this.text } : undefined,
      line,
      note,
    })
    this.moved = null
  }
}
