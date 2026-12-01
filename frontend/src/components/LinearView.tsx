import type { ItemId, LinearSnapshot } from '../engine/linear/types'

const COL_W = 96
const ITEM_W = 64
const ITEM_H = 36
const SLOTS = 9 // the most a stack holds here: 8, and one more pushed to the bottom
const TOP = 16
const MARGIN = 16
const BASE = TOP + SLOTS * ITEM_H

/**
 * Stacks as columns (top up), and the variables that hold an item (v, open) as boxes beside them.
 * Every item is drawn once, by its id, so when it moves it glides to its new place.
 */
export function LinearView({ snapshot }: { snapshot: LinearSnapshot }) {
  const heldNames = Object.keys(snapshot.held)
  const columns = snapshot.containers.length + heldNames.length
  const width = MARGIN * 2 + Math.max(columns, 1) * COL_W
  const height = BASE + 40

  const place = new Map<ItemId, { x: number; y: number }>()
  // A variable first, then the stacks: an item that's already back in a stack is drawn there.
  heldNames.forEach((name, k) => {
    const item = snapshot.held[name]
    const left = MARGIN + (snapshot.containers.length + k) * COL_W + (COL_W - ITEM_W) / 2
    if (item !== null) place.set(item, { x: left, y: BASE - ITEM_H })
  })

  snapshot.containers.forEach((c, i) => {
    const left = MARGIN + i * COL_W + (COL_W - ITEM_W) / 2
    c.items.forEach((item, j) => place.set(item, { x: left, y: BASE - (j + 1) * ITEM_H }))
  })
  return (
    <div className="chain-scroll">
      <svg className="linear-view ltr" style={{ minWidth: width * 0.7 }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={describe(snapshot)}>
        {snapshot.containers.map((c, i) => {
          const left = MARGIN + i * COL_W + (COL_W - ITEM_W) / 2 - 6
          const right = left + ITEM_W + 12
          return (
            <g key={c.name}>
              {/* An open box: the top is open, as in a drawing of a stack. */}
              <path d={`M ${left} ${TOP + ITEM_H} V ${BASE + 4} H ${right} V ${TOP + ITEM_H}`} className="stack-box" />
              <text x={(left + right) / 2} y={BASE + 26} className="container-name">{c.name}</text>
            </g>
          )
        })}
        {heldNames.map((name, k) => {
          const left = MARGIN + (snapshot.containers.length + k) * COL_W + (COL_W - ITEM_W) / 2 - 4
          return (
            <g key={name}>
              <rect x={left} y={BASE - ITEM_H - 4} width={ITEM_W + 8} height={ITEM_H + 8} rx={8} className="held-box" />
              <text x={left + (ITEM_W + 8) / 2} y={BASE + 26} className="container-name">{name}</text>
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

/** For screen readers: each stack from the top down. */
function describe(snapshot: LinearSnapshot): string {
  return snapshot.containers
    .map((c) => `${c.name}: ${c.items.length === 0 ? 'ריקה' : [...c.items].reverse().map((i) => snapshot.values[i]).join(', ')}`)
    .join('. ')
}
