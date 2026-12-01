import { useEffect, useState } from 'react'
import type { Example } from '../api'
import { isSorted } from '../engine/parse'
import { parseBrackets, parseItems } from '../engine/linear/linearParse'
import { QUEUE_GROUPS, QUEUE_OPERATIONS } from '../engine/linear/queueOperations'
import { STACK_GROUPS, STACK_OPERATIONS } from '../engine/linear/stackOperations'
import type { LinearOperation, LinearOperationGroup, LinearSnapshot } from '../engine/linear/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { LinearStage } from './LinearStage'
import { ShareBox } from './ShareBox'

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
  structure: 'stack' | 'queue'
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
  structure: 'stack',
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
  structure: 'queue',
}

export const StackExploreView = ({ shared }: { shared?: Example }) => <LinearExploreView setup={STACK} shared={shared} />
export const QueueExploreView = ({ shared }: { shared?: Example }) => <LinearExploreView setup={QUEUE} shared={shared} />

/** Free play on a stack or a queue: fill it, pick a method, watch the items move. shared: from a link. */
function LinearExploreView({ setup, shared }: { setup: Setup; shared?: Example }) {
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

  // Opened from a shared link: fill the fields with that example, and run it as if "run" was pressed.
  const [runShared, setRunShared] = useState(false)
  useEffect(() => {
    if (!shared) return
    const op = setup.operations.find((o) => o.id === shared.operationId)
    if (!op) {
      setError('לא הצלחנו לטעון את הדוגמה מהקישור.')
      return
    }
    setOperationId(op.id)
    setItemsText(shared.chain.join(', '))
    if (shared.chain2 != null) setSecondText(shared.chain2.join(', '))
    if (shared.text != null) setBracketsText(shared.text)
    if (shared.x !== null) setXText(String(shared.x))
    setRunShared(true)
  }, [shared, setup])
  useEffect(() => {
    if (!runShared) return
    setRunShared(false)
    run()
  })

  /** The example as it's set up now, for a share link; null when the fields aren't valid. */
  function example(): Example | null {
    const values = parseItems(itemsText)
    const second = parseItems(secondText)
    const text = parseBrackets(bracketsText)
    if (typeof values === 'string' || (operation.needsSecond && typeof second === 'string')) return null
    if (operation.textInput && typeof text !== 'string') return null
    return {
      operationId,
      chain: operation.textInput ? [] : values,
      x: operation.needsValue ? Number(xText) : null,
      chain2: operation.needsSecond ? (second as number[]) : null,
      structure: setup.structure,
      text: operation.textInput ? (text as string) : null,
    }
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
          <ShareBox make={example} resetKey={trace} />
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
