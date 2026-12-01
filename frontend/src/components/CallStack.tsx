import type { Frame } from '../engine/tree/types'
import type { TreeSnapshot } from '../engine/tree/types'

/** The call stack: the call running now on top, the calls waiting for it under it. */
export function CallStack({ snapshot }: { snapshot: TreeSnapshot }) {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n.value]))
  const name = (f: Frame) => `${f.fn}(${f.node === null ? 'null' : byId.get(f.node)}${'x' in snapshot.values && f.fn === 'exists' ? ', x' : ''})`
  const frames = [...snapshot.frames].reverse()

  return (
    <section className="call-stack" aria-label="מחסנית הקריאות">
      <h3>מחסנית הקריאות</h3>
      {frames.length === 0 ? (
        <p className="empty">ריקה</p>
      ) : (
        <ol className="ltr">
          {frames.map((f, i) => (
            <li key={snapshot.frames.length - i} className={i === 0 ? 'frame current' : 'frame'}>
              <span className="frame-name">{name(f)}</span>
              {Object.entries(f.locals).map(([k, v]) => <span key={k} className="frame-local">{k} = {v}</span>)}
              {f.returns !== undefined && <span className="frame-return">return {f.returns}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
