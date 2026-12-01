import { useEffect, useState } from 'react'
import { createShare, loadShare } from '../api'
import { OPERATION_GROUPS, OPERATIONS } from '../engine/operations'
import { isSorted, parseChain } from '../engine/parse'
import type { Snapshot } from '../engine/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { Stage } from './Stage'

/** Free play: build a chain, pick an operation, watch it run. */
export function ExploreView() {
  const [chainText, setChainText] = useState('3, 7, 2, 7, 5')
  const [operationId, setOperationId] = useState(OPERATIONS[0].id)
  const [xText, setXText] = useState('4')
  const [kText, setKText] = useState('1')
  const [secondText, setSecondText] = useState('1, 4, 6')
  const [trace, setTrace] = useState<Snapshot[] | null>(null)
  const [error, setError] = useState('')
  const [shareState, setShareState] = useState<'idle' | 'saving' | 'failed'>('idle')
  const [shareLink, setShareLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [loadingShared, setLoadingShared] = useState(false)
  const player = usePlayer(trace)
  const operation = OPERATIONS.find((o) => o.id === operationId)!

  // Opened from a shared link (?s=code): load that example and run it.
  useEffect(() => {
    const code = new URLSearchParams(location.search).get('s')
    if (!code) return
    setLoadingShared(true)
    loadShare(code)
      .then((example) => {
        const shared = OPERATIONS.find((o) => o.id === example.operationId)
        if (!shared) throw new Error('unknown operation')
        setOperationId(shared.id)
        setChainText(example.chain.join(', '))
        if (example.x !== null) setXText(String(example.x))
        if (example.k != null) setKText(String(example.k))
        if (example.chain2 != null) setSecondText(example.chain2.join(', '))
        setTrace(shared.run(example.chain, example.x ?? 0, example.k ?? 0, example.chain2 ?? undefined))
      })
      .catch(() => setError('לא הצלחנו לטעון את הדוגמה מהקישור.'))
      .finally(() => setLoadingShared(false))
  }, [])

  async function share() {
    const values = parseChain(chainText)
    if (typeof values === 'string') return
    setShareState('saving')
    try {
      const code = await createShare({
        operationId,
        chain: values,
        x: operation.needsValue ? Number(xText) : null,
        k: operation.needsK ? Number(kText) : null,
        chain2: operation.needsSecond ? (parseChain(secondText) as number[]) : null,
      })
      setShareLink(`${location.origin}${location.pathname}?s=${code}`)
      setShareState('idle')
      setCopied(false)
    } catch {
      setShareState('failed')
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
    } catch {
      // The link is shown on screen, it can be copied by hand.
    }
  }

  function run() {
    setShareLink('')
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
          <select value={operationId} onChange={(e) => setOperationId(e.target.value)}>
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
      {loadingShared && <p className="note">טוען את הדוגמה ששותפה... אם השרת ישן, זה יכול לקחת עד דקה.</p>}
      {trace && (
        <>
          <Stage trace={trace} player={player} />
          <div className="share">
            <button type="button" onClick={share} disabled={shareState === 'saving'}>
              {shareState === 'saving' ? 'יוצר קישור...' : 'שיתוף הדוגמה'}
            </button>
            {shareState === 'failed' && <span className="error">לא הצלחנו ליצור קישור. אפשר לנסות שוב בעוד רגע.</span>}
            {shareLink && (
              <>
                <input className="ltr share-link" readOnly value={shareLink} onFocus={(e) => e.target.select()} aria-label="קישור לשיתוף" />
                <button type="button" onClick={copy}>{copied ? 'הועתק' : 'העתקה'}</button>
              </>
            )}
          </div>
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
