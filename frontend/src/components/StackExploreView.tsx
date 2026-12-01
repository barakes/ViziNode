import { useState } from 'react'
import { parseBrackets, parseItems } from '../engine/linear/linearParse'
import { STACK_GROUPS, STACK_OPERATIONS } from '../engine/linear/stackOperations'
import type { LinearSnapshot } from '../engine/linear/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { LinearStage } from './LinearStage'

/** Free play on a stack: fill it, pick a method, watch the items move between stacks. */
export function StackExploreView() {
  const [stackText, setStackText] = useState('3, 7, 2, 7, 9')
  const [bracketsText, setBracketsText] = useState('( [ ] { } )')
  const [operationId, setOperationId] = useState(STACK_OPERATIONS[0].id)
  const [xText, setXText] = useState('7')
  const [trace, setTrace] = useState<LinearSnapshot[] | null>(null)
  const [error, setError] = useState('')
  const player = usePlayer(trace)
  const operation = STACK_OPERATIONS.find((o) => o.id === operationId)!

  // A new operation: the old run goes away, so its picture never stands beside another method's code.
  function pickOperation(id: string) {
    setOperationId(id)
    setTrace(null)
    setError('')
  }

  function run() {
    let values: number[] = []
    let text = ''
    if (operation.textInput) {
      const parsed = parseBrackets(bracketsText)
      if (typeof parsed !== 'string') {
        setError(parsed.error)
        return
      }
      text = parsed
    } else {
      const parsed = parseItems(stackText)
      if (typeof parsed === 'string') {
        setError(parsed)
        return
      }
      values = parsed
    }
    if (operation.needsItems && values.length === 0) {
      setError('הפעולה הזו צריכה מחסנית עם איבר אחד לפחות.')
      return
    }
    const x = Number(xText)
    if (operation.needsValue && (!Number.isInteger(x) || Math.abs(x) > 999)) {
      setError('x צריך להיות מספר שלם, בין 999- ל־999.')
      return
    }
    setError('')
    setTrace(operation.run(values, x, text))
  }

  return (
    <>
      <section className="setup" aria-label="הגדרות">
        {operation.textInput ? (
          <label>
            הסוגריים
            <input className="ltr" value={bracketsText} onChange={(e) => setBracketsText(e.target.value)} placeholder="( [ ] )" />
          </label>
        ) : (
          <label>
            המחסנית, מהתחתית לראש
            <input className="ltr" value={stackText} onChange={(e) => setStackText(e.target.value)} placeholder="3, 7, 2" />
          </label>
        )}
        <label>
          הפעולה
          <select value={operationId} onChange={(e) => pickOperation(e.target.value)}>
            {STACK_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {STACK_OPERATIONS.filter((o) => o.group === group.id).map((o) => (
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
        <button type="button" className="run" onClick={run}>הרצה</button>
      </section>
      <p className="hint">
        {operation.textInput
          ? 'רק סוגריים: ( ) [ ] { }. רווחים לא משנים.'
          : 'הערך האחרון ברשימה הוא הראש של המחסנית: ממנו מוציאים, ואליו מכניסים.'}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {trace && (
        <>
          <LinearStage trace={trace} player={player} />
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
