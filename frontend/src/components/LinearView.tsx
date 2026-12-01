import type { ItemId, LinearSnapshot } from '../engine/linear/types'

const ITEM_W = 64
const ITEM_H = 36
const COL_W = 96 // one stack, or one variable box
const SLOTS = 9 // the most a stack holds here: 8, and one more pushed to the bottom
const SLOT_W = 70 // one place in a queue
const QUEUE_ROW = ITEM_H + 56 // a queue, with its name above and head/tail under it
const TOP = 16
const MARGIN = 16

interface Props {
  snapshot: LinearSnapshot
  /** How many places to draw in each queue: the most it holds in the whole run, so nothing jumps. */
  queueSlots: number
}

/**
 * Queues as rows (head on the left), stacks as columns (top up), and the variables that hold
 * an item (v, open) as boxes beside them. Every item is drawn once, by its id, so it glides when it moves.
 */
export function LinearView({ snapshot, queueSlots }: Props) {
  const queues = snapshot.containers.filter((c) => c.kind === 'queue')
  const stacks = snapshot.containers.filter((c) => c.kind === 'stack')
  const heldNames = Object.keys(snapshot.held)

  const queueWidth = queues.length > 0 ? queueSlots * SLOT_W + 24 : 0
  const stacksLeft = MARGIN + queueWidth
  const stackBase = TOP + SLOTS * ITEM_H
  const queueTop = (i: number) => TOP + 20 + i * QUEUE_ROW
  // A variable box stands at the bottom beside the stacks; with queues only, under the queues
  // (beside them would make the picture too wide for a phone).
  const heldBeside = stacks.length > 0
  const heldLeft = heldBeside ? stacksLeft + stacks.length * COL_W : MARGIN
  const heldTop = heldBeside ? stackBase - ITEM_H : queueTop(queues.length) - 4
  const bottom = Math.max(
    heldBeside ? stackBase : 0,
    TOP + queues.length * QUEUE_ROW - 20,
    heldNames.length > 0 && !heldBeside ? heldTop + ITEM_H + 10 : 0,
  )
  const width = Math.max(heldLeft + (heldBeside ? heldNames.length * COL_W : 0), MARGIN + queueWidth, heldLeft + heldNames.length * COL_W) + MARGIN
  const height = bottom + 40

  const place = new Map<ItemId, { x: number; y: number }>()
  // A variable first, then the structures: an item that's already back in one is drawn there.
  heldNames.forEach((name, k) => {
    const item = snapshot.held[name]
    if (item !== null) place.set(item, { x: heldLeft + k * COL_W + (COL_W - ITEM_W) / 2, y: heldTop })
  })
  queues.forEach((q, i) => {
    q.items.forEach((item, j) => place.set(item, { x: MARGIN + 4 + j * SLOT_W, y: queueTop(i) }))
  })
  stacks.forEach((s, i) => {
    const left = stacksLeft + i * COL_W + (COL_W - ITEM_W) / 2
    s.items.forEach((item, j) => place.set(item, { x: left, y: stackBase - (j + 1) * ITEM_H }))
  })

  return (
    <div className="chain-scroll">
      <svg className="linear-view ltr" style={{ minWidth: width * 0.62 }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describe(snapshot)}>
        {queues.map((q, i) => {
          const y = queueTop(i)
          const right = MARGIN + queueSlots * SLOT_W + 4
          return (
            <g key={q.name}>
              <text x={MARGIN} y={y - 10} className="container-name start">{q.name}</text>
              {/* A tube, open at both ends: in at the tail (right), out at the head (left). */}
              <line x1={MARGIN - 2} y1={y - 2} x2={right} y2={y - 2} className="stack-box" />
              <line x1={MARGIN - 2} y1={y + ITEM_H + 2} x2={right} y2={y + ITEM_H + 2} className="stack-box" />
              <text x={MARGIN} y={y + ITEM_H + 20} className="end-label start">head</text>
              <text x={right} y={y + ITEM_H + 20} className="end-label end">tail</text>
            </g>
          )
        })}
        {stacks.map((s, i) => {
          const left = stacksLeft + i * COL_W + (COL_W - ITEM_W) / 2 - 6
          const right = left + ITEM_W + 12
          return (
            <g key={s.name}>
              {/* An open box: the top is open, as in a drawing of a stack. */}
              <path d={`M ${left} ${TOP + ITEM_H} V ${stackBase + 4} H ${right} V ${TOP + ITEM_H}`} className="stack-box" />
              <text x={(left + right) / 2} y={stackBase + 26} className="container-name">{s.name}</text>
            </g>
          )
        })}
        {heldNames.map((name, k) => {
          const left = heldLeft + k * COL_W + (COL_W - ITEM_W) / 2 - 4
          return (
            <g key={name}>
              <rect x={left} y={heldTop - 4} width={ITEM_W + 8} height={ITEM_H + 8} rx={8} className="held-box" />
              <text x={left + (ITEM_W + 8) / 2} y={heldTop + ITEM_H + 26} className="container-name">{name}</text>
            </g>
          )
        })}
        {[...place.entries()].map(([item, at]) => (
          <g key={item} className={item === snapshot.moved ? 'item moved' : 'item'} style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
            <rect width={ITEM_W} height={ITEM_H - 4} y={2} rx={6} />
            <text x={ITEM_W / 2} y={ITEM_H / 2} className="node-text">{snapshot.values[item]}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/** For screen readers: a queue from its head, a stack from its top. */
function describe(snapshot: LinearSnapshot): string {
  return snapshot.containers
    .map((c) => {
      const items = c.kind === 'queue' ? c.items : [...c.items].reverse()
      return `${c.name}: ${items.length === 0 ? 'ריק' : items.map((i) => snapshot.values[i]).join(', ')}`
    })
    .join('. ')
}
