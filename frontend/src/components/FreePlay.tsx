import { useState } from 'react'
import { ExploreView } from './ExploreView'
import { TreeExploreView } from './TreeExploreView'

type Structure = 'chain' | 'tree'

/** Free play: first pick the structure, then play with it. */
export function FreePlay() {
  const [structure, setStructure] = useState<Structure>('chain')

  return (
    <>
      <nav className="tabs structure" aria-label="מבנה נתונים">
        <button type="button" aria-pressed={structure === 'chain'} onClick={() => setStructure('chain')}>שרשרת</button>
        <button type="button" aria-pressed={structure === 'tree'} onClick={() => setStructure('tree')}>עץ בינארי</button>
      </nav>
      {structure === 'chain' ? <ExploreView /> : <TreeExploreView />}
    </>
  )
}
