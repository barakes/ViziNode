import { type Place, unreachable } from '../engine/layout'
import type { NodeId, Snapshot } from '../engine/types'

const BOX_W = 88
const VALUE_W = 56
const BOX_H = 44
const GAP = 52
const MARGIN = 24
const TOP = 96 // room for the variable labels above the nodes
const LABEL_H = 22
const ROW_H = TOP + BOX_H + 30 // from one row's boxes to the next row's boxes, with room for its labels

interface Props {
  snapshot: Snapshot
  places: Map<NodeId, Place>
}

/** The chains as boxes and arrows: value | next, the way it's drawn on the board. One row per chain. */
export function ChainView({ snapshot, places }: Props) {
  const x = (id: NodeId) => MARGIN + places.get(id)!.col * (BOX_W + GAP)
  const top = (id: NodeId) => TOP + places.get(id)!.row * ROW_H
  const all = [...places.values()]
  const cols = Math.max(1, ...all.map((p) => p.col + 1))
  const rows = Math.max(1, ...all.map((p) => p.row + 1))
  const width = cols * (BOX_W + GAP) + MARGIN * 2
  const height = TOP + (rows - 1) * ROW_H + BOX_H + 70
  const garbage = unreachable(snapshot)

  // Variables that point at a node, grouped by node so they stack instead of overlapping.
  const labels = new Map<NodeId, string[]>()
  for (const [name, id] of Object.entries(snapshot.pointers)) {
    if (id !== null) labels.set(id, [...(labels.get(id) ?? []), name])
  }

  return (
    // On a phone a long chain scrolls sideways instead of shrinking until it can't be read.
    <div className="chain-scroll">
    <svg
      className="chain-view ltr"
      style={{ minWidth: width * 0.62, maxHeight: 260 + (rows - 1) * ROW_H }}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={describe(snapshot, places)}
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="arrow-head" />
        </marker>
      </defs>

      {snapshot.nodes.map((node) => {
        if (!places.has(node.id)) return null
        const left = x(node.id)
        const y = top(node.id)
        const faded = garbage.has(node.id)
        return (
          <g key={node.id} className={faded ? 'node faded' : 'node'}>
            <rect x={left} y={y} width={VALUE_W} height={BOX_H} rx={6} className="node-value" />
            <rect x={left + VALUE_W} y={y} width={BOX_W - VALUE_W} height={BOX_H} rx={6} className="node-next" />
            <text x={left + VALUE_W / 2} y={y + BOX_H / 2} className="node-text">{node.value}</text>
            {node.next === null && (
              // null: a slash across the "next" cell, as on the board.
              <line x1={left + VALUE_W + 6} y1={y + BOX_H - 6} x2={left + BOX_W - 6} y2={y + 6} className="null-slash" />
            )}
          </g>
        )
      })}

      {snapshot.nodes.map((node) => {
        if (node.next === null || !places.has(node.id) || !places.has(node.next)) return null
        const from = places.get(node.id)!
        const to = places.get(node.next)!
        const startX = x(node.id) + VALUE_W + (BOX_W - VALUE_W) / 2
        const rowTop = top(node.id)
        const faded = garbage.has(node.id) ? ' faded' : ''
        if (to.row !== from.row) {
          // To another row (concat): a straight line from the arrow cell to the top or bottom of the target.
          const down = to.row > from.row
          const endX = x(node.next) + VALUE_W / 2
          const endY = down ? top(node.next) - 2 : top(node.next) + BOX_H + 2
          return <line key={node.id} x1={startX} y1={down ? rowTop + BOX_H : rowTop} x2={endX} y2={endY} className={'link' + faded} markerEnd="url(#arrow)" />
        }
        const startY = rowTop + BOX_H / 2
        if (to.col === from.col + 1) {
          return <line key={node.id} x1={startX} y1={startY} x2={x(node.next) - 2} y2={startY} className={'link' + faded} markerEnd="url(#arrow)" />
        }
        // Not to the neighbour: an arc, above when it goes forward, below when it goes back.
        const endX = x(node.next) + VALUE_W / 2
        const below = to.col < from.col
        const y = below ? rowTop + BOX_H : rowTop
        const bend = below ? 56 : -40
        const path = `M ${startX} ${y} C ${startX} ${y + bend}, ${endX} ${y + bend}, ${endX} ${y + (below ? 2 : -2)}`
        return <path key={node.id} d={path} className={'link' + faded} markerEnd="url(#arrow)" />
      })}

      {[...labels.entries()].map(([id, names]) =>
        names.map((name, i) => {
          if (!places.has(id)) return null
          const centre = x(id) + VALUE_W / 2
          const labelY = top(id) - 16 - (names.length - 1 - i) * LABEL_H
          return (
            <g key={name} className="pointer" style={{ transform: `translate(${centre}px, ${labelY}px)` }}>
              <text className="pointer-name" y={-4}>{name}</text>
              {i === names.length - 1 && <line x1={0} y1={0} x2={0} y2={12} className="pointer-line" markerEnd="url(#arrow)" />}
            </g>
          )
        }),
      )}
    </svg>
    </div>
  )
}

/** For screen readers: the chain in words. */
function describe(snapshot: Snapshot, places: Map<NodeId, Place>): string {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]))
  const order = [...places.entries()].sort(([, a], [, b]) => a.row - b.row || a.col - b.col).map(([id]) => id)
  const parts = order.filter((id) => byId.has(id)).map((id) => {
    const node = byId.get(id)!
    const next = node.next === null ? 'null' : String(byId.get(node.next)?.value)
    return `${node.value} מצביע ל־${next}`
  })
  return parts.join(', ')
}
