import { useEffect, useState } from 'react'
import type { Example } from '../api'
import { TREE_GROUPS, TREE_OPERATIONS } from '../engine/tree/treeOperations'
import { parseInserts, parseTree } from '../engine/tree/treeParse'
import type { TreeSnapshot } from '../engine/tree/types'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { ShareBox } from './ShareBox'
import { TreeStage } from './TreeStage'

/** Free play on a binary tree: write its levels, pick a method, watch the recursion. shared: from a link. */
export function TreeExploreView({ shared }: { shared?: Example }) {
  const [treeText, setTreeText] = useState('5, 3, 8, 1, 4, null, 9')
  const [insertsText, setInsertsText] = useState('50, 30, 70, 20, 40, 60, 80')
  const [operationId, setOperationId] = useState(TREE_OPERATIONS[0].id)
  const [xText, setXText] = useState('4')
  const [trace, setTrace] = useState<TreeSnapshot[] | null>(null)
  const [error, setError] = useState('')
  const player = usePlayer(trace)
  const operation = TREE_OPERATIONS.find((o) => o.id === operationId)!
  const byInserts = operation.input === 'inserts'

  // Opened from a shared link: set up that tree and run it. The input is checked again, as if typed.
  useEffect(() => {
    if (!shared?.tree) return
    const op = TREE_OPERATIONS.find((o) => o.id === shared.operationId)
    const text = shared.tree.map((v) => (v === null ? 'null' : String(v))).join(', ')
    const tree = op?.input === 'inserts' ? parseInserts(text) : parseTree(text)
    if (!op || typeof tree === 'string') {
      setError('לא הצלחנו לטעון את הדוגמה מהקישור.')
      return
    }
    setOperationId(op.id)
    if (op.input === 'inserts') setInsertsText(text)
    else setTreeText(text)
    if (shared.x !== null) setXText(String(shared.x))
    setTrace(op.run(tree, shared.x ?? 0))
  }, [shared])

  function example(): Example | null {
    const tree = byInserts ? parseInserts(insertsText) : parseTree(treeText)
    if (typeof tree === 'string') return null
    return {
      operationId,
      chain: [],
      x: operation.needsValue ? Number(xText) : null,
      structure: 'tree',
      tree,
    }
  }

  // A new operation: the old run goes away, so its picture never stands beside another method's code.
  function pickOperation(id: string) {
    setOperationId(id)
    setTrace(null)
    setError('')
  }

  function run() {
    const levels = byInserts ? parseInserts(insertsText) : parseTree(treeText)
    if (typeof levels === 'string') {
      setError(levels)
      return
    }
    if (operation.needsNodes && levels.length === 0) {
      setError('הפעולה הזו צריכה עץ עם צומת אחד לפחות.')
      return
    }
    const x = Number(xText)
    if (operation.needsValue && (!Number.isInteger(x) || Math.abs(x) > 999)) {
      setError('x צריך להיות מספר שלם, בין 999- ל־999.')
      return
    }
    setError('')
    setTrace(operation.run(levels, x))
  }

  return (
    <>
      <section className="setup" aria-label="הגדרות">
        {byInserts ? (
          <label>
            ערכים להכנסה, לפי הסדר
            <input className="ltr tree-input" value={insertsText} onChange={(e) => setInsertsText(e.target.value)} placeholder="50, 30, 70" />
          </label>
        ) : (
          <label>
            העץ, לפי רמות
            <input className="ltr tree-input" value={treeText} onChange={(e) => setTreeText(e.target.value)} placeholder="5, 3, 8, null, 4" />
          </label>
        )}
        <label>
          הפעולה
          <select value={operationId} onChange={(e) => pickOperation(e.target.value)}>
            {TREE_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {TREE_OPERATIONS.filter((o) => o.group === group.id).map((o) => (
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
        {byInserts
          ? 'כל ערך נכנס לעץ חיפוש בתורו: קטן הולך שמאלה, גדול או שווה הולך ימינה.'
          : 'כותבים את העץ שורה אחרי שורה, משמאל לימין. null במקום שאין בו צומת.'}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {trace && (
        <>
          <TreeStage trace={trace} player={player} prints={operation.prints === true} />
          <ShareBox make={example} resetKey={trace} />
          <CodePanel lines={operation.code.unit4} current={trace[player.step]?.line ?? ''} />
        </>
      )}
    </>
  )
}
