import { useState } from 'react'
import { OPERATIONS } from '../engine/operations'
import { parseChain } from '../engine/parse'
import type { Snapshot } from '../engine/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { Stage } from './Stage'

/** Free play: build a chain, pick an operation, watch it run. */
export function ExploreView() {
  const [chainText, setChainText] = useState('3, 7, 2, 7, 5')
  const [operationId, setOperationId] = useState(OPERATIONS[0].id)
  const [xText, setXText] = useState('4')
  const [trace, setTrace] = useState<Snapshot[] | null>(null)
  const [error, setError] = useState('')
  const player = usePlayer(trace)
  const operation = OPERATIONS.find((o) => o.id === operationId)!

  function run() {
    const values = parseChain(chainText)
    if (typeof values === 'string') {
      setError(values)
      return
    }
    const x = Number(xText)
    if (operation.needsValue && (!Number.isInteger(x) || Math.abs(x) > 999)) {
      setError('x צריך להיות מספר שלם, בין 999- ל־999.')
      return
    }
    setError('')
    setTrace(operation.run(values, x))
  }

  return (
    <>
      <section className="setup" aria-label="הגדרות">
        <label>
          השרשרת
          <input className="ltr" value={chainText} onChange={(e) => setChainText(e.target.value)} placeholder="3, 7, 2" />
        </label>
        <label>
          הפעולה
          <select value={operationId} onChange={(e) => setOperationId(e.target.value)}>
            {OPERATIONS.map((o) => (
              <option key={o.id} value={o.id}>{o.title}</option>
            ))}
          </select>
        </label>
        {operation.needsValue && (
          <label className="x-field">
            x
            <input className="ltr" inputMode="numeric" value={xText} onChange={(e) => setXText(e.target.value)} />
          </label>
        )}
        <button type="button" className="run" onClick={run}>הרצה</button>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      {trace && (
        <>
          <Stage trace={trace} player={player} />
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
