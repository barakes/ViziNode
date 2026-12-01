import { useEffect, useState } from 'react'

// The first screen: proof that the page and the server talk to each other.
// The server is optional: everything that draws works without it.
type ServerState = 'checking' | 'ok' | 'asleep'

function App() {
  const [server, setServer] = useState<ServerState>('checking')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => setServer(response.ok ? 'ok' : 'asleep'))
      .catch(() => setServer('asleep'))
  }, [])

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px' }}>
      <h1 style={{ marginBottom: 4 }}>ViziNode</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>רואים מבני נתונים זזים, צעד אחרי צעד.</p>
      <p className="ltr" style={{ fontSize: 22 }}>
        <code>3 → 7 → 2 → null</code>
      </p>
      <p>
        השרת:{' '}
        {server === 'checking' ? 'בודק...' : server === 'ok' ? 'מחובר' : 'לא זמין כרגע'}
      </p>
    </main>
  )
}

export default App
