import { useEffect, useState } from 'react'
import { type Example, loadShare } from '../api'
import { ExploreView } from './ExploreView'
import { QueueExploreView, StackExploreView } from './StackExploreView'
import { TreeExploreView } from './TreeExploreView'

type Structure = 'chain' | 'tree' | 'stack' | 'queue'

/** Free play: first pick the structure, then play with it. A shared link (?s=code) opens its example. */
export function FreePlay() {
  const [structure, setStructure] = useState<Structure>('chain')
  const [shared, setShared] = useState<Example | undefined>()
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const code = new URLSearchParams(location.search).get('s')
    if (!code) return
    setLoading(true)
    loadShare(code)
      .then((example) => {
        setStructure(example.structure ?? 'chain')
        setShared(example)
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <nav className="tabs structure" aria-label="מבנה נתונים">
        <button type="button" aria-pressed={structure === 'chain'} onClick={() => setStructure('chain')}>שרשרת</button>
        <button type="button" aria-pressed={structure === 'tree'} onClick={() => setStructure('tree')}>עץ בינארי</button>
        <button type="button" aria-pressed={structure === 'stack'} onClick={() => setStructure('stack')}>מחסנית</button>
        <button type="button" aria-pressed={structure === 'queue'} onClick={() => setStructure('queue')}>תור</button>
      </nav>
      {loading && <p className="note">טוען את הדוגמה ששותפה... אם השרת ישן, זה יכול לקחת עד דקה.</p>}
      {failed && <p className="error" role="alert">לא הצלחנו לטעון את הדוגמה מהקישור.</p>}
      {structure === 'chain' && <ExploreView shared={(shared?.structure ?? 'chain') === 'chain' ? shared : undefined} />}
      {structure === 'tree' && <TreeExploreView shared={shared?.structure === 'tree' ? shared : undefined} />}
      {structure === 'stack' && <StackExploreView shared={shared?.structure === 'stack' ? shared : undefined} />}
      {structure === 'queue' && <QueueExploreView shared={shared?.structure === 'queue' ? shared : undefined} />}
    </>
  )
}
