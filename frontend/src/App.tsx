import { useEffect, useMemo, useState } from 'react'
import { ChainView } from './components/ChainView'
import { CodePanel } from './components/CodePanel'
import { Controls } from './components/Controls'
import { layoutOrder } from './engine/layout'
import { OPERATIONS } from './engine/operations'
import type { Snapshot } from './engine/types'

const MAX_NODES = 8

/** "3, 7, 2" into numbers, or a message saying what's wrong. */
function parseChain(text: string): number[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  if (parts.length > MAX_NODES) return `עד ${MAX_NODES} צמתים, כדי שהכול ייכנס במסך.`
  const values = parts.map(Number)
  if (values.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return 'רק מספרים שלמים, בין 999- ל־999.'
  return values
}

function App() {
  const [chainText, setChainText] = useState('3, 7, 2, 7, 5')
  const [operationId, setOperationId] = useState(OPERATIONS[0].id)
  const [xText, setXText] = useState('4')
  const [trace, setTrace] = useState<Snapshot[] | null>(null)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(900)
  const [error, setError] = useState('')

  const operation = OPERATIONS.find((o) => o.id === operationId)!
  const order = useMemo(() => (trace ? layoutOrder(trace) : []), [trace])

  // Playing: one step every `speed` milliseconds, and stop at the end.
  useEffect(() => {
    if (!playing || !trace) return
    if (step >= trace.length - 1) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setStep((s) => s + 1), speed)
    return () => clearTimeout(timer)
  }, [playing, step, speed, trace])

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
    setStep(0)
    setPlaying(false)
  }

  const snapshot = trace?.[step]
  const nullPointers = snapshot ? Object.entries(snapshot.pointers).filter(([, id]) => id === null) : []
  const plainValues = snapshot ? Object.entries(snapshot.values) : []

  return (
    <main className="page">
      <header>
        <h1>ViziNode</h1>
        <p className="tagline">רואים מבני נתונים זזים, צעד אחרי צעד.</p>
      </header>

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

      {trace && snapshot && (
        <>
          <section className="stage">
            <ChainView snapshot={snapshot} order={order} />
            <p className="note" aria-live="polite">{snapshot.note}</p>
            {(nullPointers.length > 0 || plainValues.length > 0) && (
              <p className="variables ltr">
                {plainValues.map(([name, value]) => <span key={name}>{name} = {value}</span>)}
                {nullPointers.map(([name]) => <span key={name}>{name} = null</span>)}
              </p>
            )}
            <Controls
              step={step}
              total={trace.length}
              playing={playing}
              speed={speed}
              onStep={(s) => { setPlaying(false); setStep(Math.max(0, Math.min(trace.length - 1, s))) }}
              onPlay={() => {
                if (step >= trace.length - 1) setStep(0)
                setPlaying((p) => !p)
              }}
              onSpeed={setSpeed}
            />
          </section>
          <CodePanel lines={operation.code.unit4} current={snapshot.line} />
        </>
      )}
    </main>
  )
}

export default App
