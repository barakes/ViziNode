import type { CodeLine } from '../engine/types'

const KEYWORDS = /\b(public|static|void|int|boolean|char|for|while|if|else|return|new|null|true|false)\b/g

/** The Java code, with the line that runs now marked. */
export function CodePanel({ lines, current }: { lines: CodeLine[]; current: string }) {
  return (
    <pre className="code-panel ltr" aria-label="הקוד">
      {lines.map((line, i) => (
        <div key={line.key} className={line.key === current ? 'code-line current' : 'code-line'}>
          <span className="line-number">{i + 1}</span>
          <code>{highlight(line.text)}</code>
        </div>
      ))}
    </pre>
  )
}

function highlight(text: string) {
  const parts: (string | React.JSX.Element)[] = []
  let last = 0
  for (const match of text.matchAll(KEYWORDS)) {
    parts.push(text.slice(last, match.index))
    parts.push(<span key={match.index} className="keyword">{match[0]}</span>)
    last = match.index + match[0].length
  }
  parts.push(text.slice(last))
  return parts
}
