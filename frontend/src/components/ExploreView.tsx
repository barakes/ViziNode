import { useEffect, useState } from 'react'
import type { Example } from '../api'
import { OPERATION_GROUPS, OPERATIONS } from '../engine/operations'
import { isSorted, parseChain } from '../engine/parse'
import type { Snapshot } from '../engine/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { ShareBox } from './ShareBox'
import { Stage } from './Stage'

/** Free play: build a chain, pick an operation, watch it run. shared: an example opened from a link. */
export function ExploreView({ shared }: { shared?: Example }) {
  const [chainText, setChainText] = useState('3, 7, 2, 7, 5')
  const [operationId, setOperationId] = useState(OPERATIONS[0].id)
  const [xText, setXText] = useState('4')
  const [kText, setKText] = useState('1')
  const [secondText, setSecondText] = useState('1, 4, 6')
  const [trace, setTrace] = useState<Snapshot[] | null>(null)
  const [error, setError] = useState('')
  const player = usePlayer(trace)
  const operation = OPERATIONS.find((o) => o.id === operationId)!

  // Opened from a shared link: set up that example and run it.
  useEffect(() => {
    if (!shared) return
    const op = OPERATIONS.find((o) => o.id === shared.operationId)
    const values = parseChain(shared.chain.join(', '))
    const second = shared.chain2 == null ? undefined : parseChain(shared.chain2.join(', '))
    if (!op || typeof values === 'string' || typeof second === 'string') {
      setError('לא הצלחנו לטעון את הדוגמה מהקישור.')
      return
    }
    setOperationId(op.id)
    setChainText(values.join(', '))
    if (shared.x !== null) setXText(String(shared.x))
    if (shared.k != null) setKText(String(shared.k))
    if (second) setSecondText(second.join(', '))
    setTrace(op.run(values, shared.x ?? 0, shared.k ?? 0, second))
  }, [shared])

  function example(): Example | null {
    const values = parseChain(chainText)
    const second = parseChain(secondText)
    if (typeof values === 'string' || (operation.needsSecond && typeof second === 'string')) return null
    return {
      operationId,
      chain: values,
      x: operation.needsValue ? Number(xText) : null,
      k: operation.needsK ? Number(kText) : null,
      chain2: operation.needsSecond ? (second as number[]) : null,
    }
  }

  // A new operation: the old run goes away, so its picture never stands beside another method's code.
  function pickOperation(id: string) {
    setOperationId(id)
    setTrace(null)
    setError('')
  }

  function run() {
    const values = parseChain(chainText)
    if (typeof values === 'string') {
      setError(values)
      return
    }
    const second = operation.needsSecond ? parseChain(secondText) : undefined
    if (typeof second === 'string') {
      setError('בשרשרת השנייה: ' + second)
      return
    }
    if (operation.needsNodes && values.length === 0) {
      setError('הפעולה הזו צריכה שרשרת עם צומת אחד לפחות.')
      return
    }
    if (operation.needsSorted && (!isSorted(values) || (second && !isSorted(second)))) {
      setError(second
        ? 'הפעולה הזו עובדת על שתי שרשראות ממוינות מהקטן לגדול, למשל: 2, 5, 9 ו־1, 4, 6'
        : 'הפעולה הזו עובדת על שרשרת ממוינת מהקטן לגדול, למשל: 2, 5, 9, 12')
      return
    }
    const x = Number(xText)
    if (operation.needsValue && (!Number.isInteger(x) || Math.abs(x) > 999)) {
      setError('x צריך להיות מספר שלם, בין 999- ל־999.')
      return
    }
    const k = Number(kText)
    if (operation.needsK && (!Number.isInteger(k) || k < 0 || k > values.length)) {
      setError(`k צריך להיות מקום בשרשרת: מספר שלם בין 0 ל־${values.length}. (0 = בהתחלה)`)
      return
    }
    setError('')
    setTrace(operation.run(values, x, k, second))
  }

  return (
    <>
      <section className="setup" aria-label="הגדרות">
        <label>
          {operation.needsSecond ? 'lst1' : 'השרשרת'}
          <input className="ltr" value={chainText} onChange={(e) => setChainText(e.target.value)} placeholder="3, 7, 2" />
        </label>
        {operation.needsSecond && (
          <label>
            lst2
            <input className="ltr" value={secondText} onChange={(e) => setSecondText(e.target.value)} placeholder="1, 4, 6" />
          </label>
        )}
        <label>
          הפעולה
          <select value={operationId} onChange={(e) => pickOperation(e.target.value)}>
            {OPERATION_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {OPERATIONS.filter((o) => o.group === group.id).map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {operation.needsValue && (
          <label className="x-field">
            x
            <input className="ltr" inputMode="numeric" value={xText} onChange={(e) => setXText(e.target.value)} />
          </label>
        )}
        {operation.needsK && (
          <label className="x-field">
            k
            <input className="ltr" inputMode="numeric" value={kText} onChange={(e) => setKText(e.target.value)} />
          </label>
        )}
        <button type="button" className="run" onClick={run}>הרצה</button>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      {trace && (
        <>
          <Stage trace={trace} player={player} />
          <ShareBox make={example} resetKey={trace} />
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
