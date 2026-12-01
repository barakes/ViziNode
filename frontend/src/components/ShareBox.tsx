import { useEffect, useState } from 'react'
import { createShare, type Example } from '../api'

interface Props {
  /** The example as it's set up now, or null when the input isn't valid. */
  make: () => Example | null
  /** When this changes (a new run), the old link is cleared. */
  resetKey: unknown
}

/** "Share this example": saves it on the server and shows a short link to copy. */
export function ShareBox({ make, resetKey }: Props) {
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setLink('')
    setState('idle')
  }, [resetKey])

  async function share() {
    const example = make()
    if (!example) return
    setState('saving')
    try {
      const code = await createShare(example)
      setLink(`${location.origin}${location.pathname}?s=${code}`)
      setState('idle')
      setCopied(false)
    } catch {
      setState('failed')
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // The link is shown on screen, it can be copied by hand.
    }
  }

  return (
    <div className="share">
      <button type="button" onClick={share} disabled={state === 'saving'}>
        {state === 'saving' ? 'יוצר קישור...' : 'שיתוף הדוגמה'}
      </button>
      {state === 'failed' && <span className="error">לא הצלחנו ליצור קישור. אפשר לנסות שוב בעוד רגע.</span>}
      {link && (
        <>
          <input className="ltr share-link" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="קישור לשיתוף" />
          <button type="button" onClick={copy}>{copied ? 'הועתק' : 'העתקה'}</button>
        </>
      )}
    </div>
  )
}
