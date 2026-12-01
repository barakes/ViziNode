import { useState } from 'react'
import { ExploreView } from './components/ExploreView'
import { QuestionView } from './components/QuestionView'

type Mode = 'explore' | 'questions'

function App() {
  const [mode, setMode] = useState<Mode>('explore')

  return (
    <main className="page">
      <header>
        <h1>ViziNode</h1>
        <p className="tagline">רואים מבני נתונים זזים, צעד אחרי צעד.</p>
      </header>

      <nav className="tabs" aria-label="מצב">
        <button type="button" aria-pressed={mode === 'explore'} onClick={() => setMode('explore')}>משחק חופשי</button>
        <button type="button" aria-pressed={mode === 'questions'} onClick={() => setMode('questions')}>שאלות בסגנון מבחן</button>
      </nav>

      {mode === 'explore' ? <ExploreView /> : <QuestionView />}
    </main>
  )
}

export default App
