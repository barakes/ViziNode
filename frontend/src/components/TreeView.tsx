import { treeLayout } from '../engine/tree/treeTracer'
import type { TreeSnapshot } from '../engine/tree/types'
import type { NodeId } from '../engine/types'

const COL_W = 64
const ROW_H = 78
const R = 22
const MARGIN = 36

/**
 * The tree, drawn by levels. The call running now has its node marked "t" (or "cur" in a loop);
 * the calls waiting under it on the stack, and the nodes waiting in a queue, are outlined with dashes.
 * A call on an empty child shows a small "null" where that child would be.
 */
export function TreeView({ snapshot }: { snapshot: TreeSnapshot }) {
  const places = treeLayout(snapshot)
  const all = [...places.values()]
  const cols = Math.max(1, ...all.map((p) => p.col + 1))
  const rows = Math.max(1, ...all.map((p) => p.row + 1))
  const cx = (id: NodeId) => MARGIN + places.get(id)!.col * COL_W + COL_W / 2
  const cy = (id: NodeId) => MARGIN + 12 + places.get(id)!.row * ROW_H
  const width = cols * COL_W + MARGIN * 2
  const height = rows * ROW_H + MARGIN + 40

  const current = snapshot.frames.at(-1)
  // Waiting: the nodes of the calls under the current one, and the nodes in the queue.
  const waiting = new Set([...snapshot.frames.slice(0, -1).map((f) => f.node), ...(snapshot.queue ?? [])].filter((n) => n !== null))
  const pointer = current?.pointer ?? 't'
  const order = new Map(snapshot.output.map((id, i) => [id, i + 1]))

  // Where a call on an empty child points: below its parent, to the side.
  let nullSpot: { x: number; y: number; px: number; py: number } | null = null
  if (current && current.node === null && current.parent !== null && places.has(current.parent)) {
    const px = cx(current.parent)
    const py = cy(current.parent)
    nullSpot = { x: px + (current.side === 'left' ? -COL_W / 2 : COL_W / 2), y: py + ROW_H * 0.8, px, py }
  }

  if (snapshot.nodes.length === 0) {
    return <p className="note">העץ ריק (null).</p>
  }

  return (
    <div className="chain-scroll">
      <svg className="tree-view ltr" style={{ minWidth: width * 0.62 }} viewBox={`0 0 ${width} ${height + (nullSpot ? 10 : 0)}`} role="img" aria-label="העץ">
        {snapshot.nodes.flatMap((n) =>
          [n.left, n.right].filter((c): c is NodeId => c !== null && places.has(c)).map((c) => (
            <line key={`${n.id}-${c}`} x1={cx(n.id)} y1={cy(n.id) + R} x2={cx(c)} y2={cy(c) - R} className="link" />
          )),
        )}
        {nullSpot && (
          <g className="null-spot">
            <line x1={nullSpot.px} y1={nullSpot.py + R} x2={nullSpot.x} y2={nullSpot.y - 12} className="link dashed" />
            <text x={nullSpot.x} y={nullSpot.y} className="null-text">null</text>
            <text x={nullSpot.x} y={nullSpot.y + 18} className="pointer-name">{pointer}</text>
          </g>
        )}
        {snapshot.nodes.filter((n) => places.has(n.id)).map((n) => {
          const isCurrent = current?.node === n.id
          const className = ['tree-node', isCurrent ? 'current' : '', waiting.has(n.id) ? 'waiting' : ''].join(' ')
          return (
            <g key={n.id} className={className}>
              <circle cx={cx(n.id)} cy={cy(n.id)} r={R} />
              <text x={cx(n.id)} y={cy(n.id)} className="node-text">{n.value}</text>
              {isCurrent && <text x={cx(n.id) + R + 4} y={cy(n.id) - R + 2} className="pointer-name tree-t">{pointer}</text>}
              {order.has(n.id) && <text x={cx(n.id)} y={cy(n.id) + R + 16} className="print-order">{order.get(n.id)}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
