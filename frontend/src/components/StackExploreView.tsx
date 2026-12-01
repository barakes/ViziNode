import { useState } from 'react'
import { isSorted } from '../engine/parse'
import { parseBrackets, parseItems } from '../engine/linear/linearParse'
import { QUEUE_GROUPS, QUEUE_OPERATIONS } from '../engine/linear/queueOperations'
import { STACK_GROUPS, STACK_OPERATIONS } from '../engine/linear/stackOperations'
import type { LinearOperation, LinearOperationGroup, LinearSnapshot } from '../engine/linear/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { LinearStage } from './LinearStage'

interface Setup {
  operations: LinearOperation[]
  groups: { id: LinearOperationGroup; title: string }[]
  /** The input's label, and the second one's (two queues). */
  label: string
  secondLabel: string
  hint: string
  start: string
  secondStart: string
  /** "מחסנית" / "תור": for the messages. */
  name: string
}

const STACK: Setup = {
  operations: STACK_OPERATIONS,
  groups: STACK_GROUPS,
  label: 'המחסנית, מהתחתית לראש',
  secondLabel: '',
  hint: 'הערך האחרון ברשימה הוא הראש של המחסנית: ממנו מוציאים, ואליו מכניסים.',
  start: '3, 7, 2, 7, 9',
  secondStart: '',
  name: 'מחסנית',
}

const QUEUE: Setup = {
  operations: QUEUE_OPERATIONS,
  groups: QUEUE_GROUPS,
  label: 'התור, מהראש לסוף',
  secondLabel: 'q2',
  hint: 'הערך הראשון ברשימה הוא הראש של התור: ממנו מוציאים. מכניסים בסוף.',
  start: '3, 7, 2, 7, 9',
  secondStart: '2, 3, 10, 12',
  name: 'תור',
}

export const StackExploreView = () => <LinearExploreView setup={STACK} />
export const QueueExploreView = () => <LinearExploreView setup={QUEUE} />

/** Free play on a stack or a queue: fill it, pick a method, watch the items move. */
function LinearExploreView({ setup }: { setup: Setup }) {
  const [itemsText, setItemsText] = useState(setup.start)
  const [secondText, setSecondText] = useState(setup.secondStart)
  const [bracketsText, setBracketsText] = useState('( [ ] { } )')
  const [operationId, setOperationId] = useState(setup.operations[0].id)
  const [xText, setXText] = useState('7')
  const [trace, setTrace] = useState<LinearSnapshot[] | null>(null)
  const [error, setError] = useState('')
  const player = usePlayer(trace)
  const operation = setup.operations.find((o) => o.id === operationId)!

  // A new operation: the old run goes away, so its picture never stands beside another method's code.
  // Merging needs sorted queues: if what's written isn't sorted, start from a sorted example.
  function pickOperation(id: string) {
    setOperationId(id)
    setTrace(null)
    setError('')
    const picked = setup.operations.find((o) => o.id === id)!
    const values = parseItems(itemsText)
    if (picked.needsSorted && (typeof values === 'string' || !isSorted(values))) setItemsText('1, 4, 9')
  }

  function run() {
    let values: number[] = []
    let second: number[] | undefined
    let text = ''
    if (operation.textInput) {
      const parsed = parseBrackets(bracketsText)
      if (typeof parsed !== 'string') {
        setError(parsed.error)
        return
      }
      text = parsed
    } else {
      const parsed = parseItems(itemsText)
      if (typeof parsed === 'string') {
        setError(parsed)
        return
      }
      values = parsed
    }
    if (operation.needsSecond) {
      const parsed = parseItems(secondText)
      if (typeof parsed === 'string') {
        setError(`ב־${setup.secondLabel}: ${parsed}`)
        return
      }
      second = parsed
    }
    if (operation.needsSorted && (!isSorted(values) || !isSorted(second ?? []))) {
      setError('הפעולה הזו עובדת על תורים ממוינים, הקטן בראש. למשל: 1, 4, 9 ו־2, 3, 10')
      return
    }
    if (operation.needsItems && values.length === 0) {
      setError(`הפעולה הזו צריכה ${setup.name} עם איבר אחד לפחות.`)
      return
    }
    const x = Number(xText)
    if (operation.needsValue && (!Number.isInteger(x) || Math.abs(x) > 999)) {
      setError('x צריך להיות מספר שלם, בין 999- ל־999.')
      return
    }
    setError('')
    setTrace(operation.run(values, x, text, second))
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
            {operation.needsSecond ? 'q1' : setup.label}
            <input className="ltr" value={itemsText} onChange={(e) => setItemsText(e.target.value)} placeholder="3, 7, 2" />
          </label>
        )}
        {operation.needsSecond && (
          <label>
            {setup.secondLabel}
            <input className="ltr" value={secondText} onChange={(e) => setSecondText(e.target.value)} placeholder="2, 3, 10" />
          </label>
        )}
        <label>
          הפעולה
          <select value={operationId} onChange={(e) => pickOperation(e.target.value)}>
            {setup.groups.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {setup.operations.filter((o) => o.group === group.id).map((o) => (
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
      <p className="hint">{operation.textInput ? 'רק סוגריים: ( ) [ ] { }. רווחים לא משנים.' : setup.hint}</p>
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
