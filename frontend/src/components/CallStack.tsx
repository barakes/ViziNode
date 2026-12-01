import type { Frame, TreeSnapshot } from '../engine/tree/types'

/**
 * The call stack: the call running now on top, the calls waiting for it under it.
 * In the level-order walk, the queue is shown under it: head first.
 */
export function CallStack({ snapshot }: { snapshot: TreeSnapshot }) {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n.value]))
  const name = (f: Frame) => `${f.fn}(${f.node === null ? 'null' : byId.get(f.node)}${f.args ? ', ' + f.args : ''})`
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
      {snapshot.queue && (
        <>
          <h3 className="queue-title">התור</h3>
          {snapshot.queue.length === 0 ? (
            <p className="empty">ריק</p>
          ) : (
            <p className="queue ltr">
              <span className="queue-end">head</span>
              {snapshot.queue.map((id, i) => <span key={`${id}-${i}`} className="queue-item">{byId.get(id)}</span>)}
              <span className="queue-end">tail</span>
            </p>
          )}
        </>
      )}
    </section>
  )
}
