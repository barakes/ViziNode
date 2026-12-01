// The server's address. While developing it's the same site (Vite passes /api on to port 8080).
// On Render the page and the server are two sites: VITE_API_URL is set when the page is built.
const API = import.meta.env.VITE_API_URL ?? ''

export interface Example {
  operationId: string
  chain: number[]
  x: number | null
  /** A place in the chain, only for the operations that need one (insert after the k-th node). */
  k?: number | null
  /** The second chain, only for the operations on two chains (merge, concat, equals). */
  chain2?: number[] | null
  /** chain (also when missing), tree, stack or queue. A stack or a queue comes in chain (a second queue in chain2). */
  structure?: 'chain' | 'tree' | 'stack' | 'queue'
  /** A tree's levels, with null where there's no node (or, for a search tree, the values inserted in order). */
  tree?: (number | null)[] | null
  /** The brackets, for the balanced-brackets method on a stack. */
  text?: string | null
}

/**
 * Reports an answer for the anonymous statistics. Never waits and never fails loudly:
 * the answer was already checked on the page, and a sleeping server mustn't slow the student down.
 */
export function reportAttempt(questionId: string, correct: boolean, answer: string): void {
  fetch(`${API}/api/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, correct, answer }),
    keepalive: true,
  }).catch(() => {
    // Not counted this time: that's fine.
  })
}

export async function createShare(example: Example): Promise<string> {
  const response = await fetch(`${API}/api/shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(example),
  })
  if (!response.ok) throw new Error(`share: ${response.status}`)
  return (await response.json()).code
}

export async function loadShare(code: string): Promise<Example> {
  const response = await fetch(`${API}/api/shares/${encodeURIComponent(code)}`)
  if (!response.ok) throw new Error(`share: ${response.status}`)
  return response.json()
}
